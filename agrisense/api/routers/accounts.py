"""Account sessions and private field notebooks."""
from datetime import datetime, timedelta, timezone
import os
import json
import smtplib
import ssl
from email.message import EmailMessage
import hashlib
import hmac
import secrets
import time
from threading import Lock
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, Response, File, Form, UploadFile
from fastapi.exceptions import RequestValidationError
from fastapi.routing import APIRoute
from pydantic import BaseModel, Field, SecretStr, field_validator
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from agrisense.api.db.models import FederatedRound, RecordedScan, EmailCode, Account, AccountSession, NotebookEntry
from agrisense.api.db.session import get_db

PREFIX = "/api/v1/account"
COOKIE = "cropdet_session"
SESSION_DAYS = 14
ITERATIONS = 600_000
DUMMY_SALT = secrets.token_hex(16)
# Bound password hashing attempts per client in each server process.
_attempts = {}
_lock = Lock()


def account_request(request: Request, response: Response):
    response.headers["Cache-Control"] = "no-store"
    if request.method != "GET" and request.headers.get("X-CropDet-Request") != "1":
        raise HTTPException(403, "request_rejected")


class AccountRoute(APIRoute):
    def get_route_handler(self):
        handle = super().get_route_handler()

        async def dispatch(request):
            try:
                return await handle(request)
            except RequestValidationError:
                # Credential validation errors must never reflect submitted values.
                raise HTTPException(422, "invalid_form") from None

        return dispatch


router = APIRouter(prefix=PREFIX, tags=["Account"], dependencies=[Depends(account_request)], route_class=AccountRoute)


class Credentials(BaseModel):
    # The existing unique login column supports legacy email and verified E.164 identifiers.
    email: str = Field(min_length=3, max_length=254)
    password: SecretStr = Field(min_length=1, max_length=256)

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value):
        return value.strip().casefold() if isinstance(value, str) else value


class EmailAddress(BaseModel):
    email: str = Field(max_length=254, pattern=r"^[A-Za-z0-9_+%-]+(?:[.][A-Za-z0-9_+%-]+)*@[A-Za-z0-9-]+(?:[.][A-Za-z0-9-]+)+$")

    @field_validator("email", mode="before")
    @classmethod
    def normalize(cls, value):
        return value.strip().casefold() if isinstance(value, str) else value


class CodeRequest(EmailAddress):
    purpose: Literal["register", "reset"]


class VerifiedEmail(EmailAddress):
    code: str = Field(pattern=r"^[0-9]{6}$")
    password: SecretStr = Field(min_length=12, max_length=256)


class Registration(VerifiedEmail):
    name: str = Field(min_length=1, max_length=80)
    role: Literal["farmer", "agronomist", "researcher"]
    focus: str = Field(max_length=120, default="")

    @field_validator("name", "focus", mode="before")
    @classmethod
    def trim(cls, value):
        return value.strip() if isinstance(value, str) else value


class Entry(BaseModel):
    key: UUID
    kind: Literal["note", "real_scan", "correction"]
    text: str = Field(min_length=1, max_length=2000)

    @field_validator("text", mode="before")
    @classmethod
    def trim(cls, value):
        return value.strip() if isinstance(value, str) else value


def check_rate(request: Request):
    address = request.client.host if request.client else "local"
    now = time.monotonic()
    with _lock:
        for key in [k for k, (_, expiry) in _attempts.items() if expiry <= now]:
            del _attempts[key]
        count, expiry = _attempts.get(address, (0, now + 60))
        if count >= 20:
            raise HTTPException(429, "try_later")
        _attempts[address] = count + 1, expiry


def derive(password: SecretStr, salt: str, rounds: int):
    return hashlib.pbkdf2_hmac("sha256", password.get_secret_value().encode(), bytes.fromhex(salt), rounds).hex()


def fingerprint(token: str):
    return hashlib.sha256(token.encode()).hexdigest()


def public_profile(user):
    return {"id": user.id, "name": user.name, "email": user.email, "role": user.role, "focus": user.focus}


def issue_session(request, response, db, user):
    old = request.cookies.get(COOKIE)
    if old:
        db.query(AccountSession).filter_by(digest=fingerprint(old)).delete()
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    db.query(AccountSession).filter(AccountSession.expires_at <= now).delete()
    token = secrets.token_urlsafe(32)
    db.add(AccountSession(digest=fingerprint(token), user_id=user.id, expires_at=now + timedelta(days=SESSION_DAYS)))
    db.commit()
    response.set_cookie(COOKIE, token, max_age=SESSION_DAYS*86400, path=PREFIX, httponly=True,
                        secure=request.url.scheme == "https", samesite="lax")
    return public_profile(user)


def current_user(request: Request, db: Session = Depends(get_db)):
    token = request.cookies.get(COOKIE)
    session = db.get(AccountSession, fingerprint(token)) if token else None
    if not session or session.expires_at <= datetime.now(timezone.utc).replace(tzinfo=None):
        raise HTTPException(401, "signed_out")
    return db.get(Account, session.user_id)


def deliver_code(email, purpose, code):
    host, sender = os.getenv("SMTP_HOST"), os.getenv("SMTP_FROM")
    if not host or not sender:
        raise HTTPException(503, "mail_unavailable")
    message = EmailMessage()
    message["From"], message["To"] = sender, email
    action = "registration" if purpose == "register" else "password reset"
    message["Subject"] = f"Your CropDet {action} code"
    message.set_content(f"Enter {code} to complete your CropDet {action}. The code expires in 10 minutes.")
    try:
        port = int(os.getenv("SMTP_PORT", "587"))
        context = ssl.create_default_context()
        connection = (smtplib.SMTP_SSL(host, port, timeout=8, context=context) if port == 465
                      else smtplib.SMTP(host, port, timeout=8))
        with connection as smtp:
            if port != 465:
                smtp.starttls(context=context)
            if os.getenv("SMTP_USERNAME"):
                smtp.login(os.environ["SMTP_USERNAME"], os.getenv("SMTP_PASSWORD", ""))
            smtp.send_message(message)
    except (OSError, ValueError, smtplib.SMTPException):
        raise HTTPException(503, "mail_unavailable") from None


@router.post("/send-code", dependencies=[Depends(check_rate)])
def send_code(data: CodeRequest, db: Session = Depends(get_db)):
    now = int(time.time())
    rows = db.query(EmailCode).filter_by(email=data.email, purpose=data.purpose)
    db.query(EmailCode).filter(EmailCode.issued <= now - 600).delete()
    rows.filter(EmailCode.issued <= now - 60).delete()
    salt = secrets.token_hex(16)
    code = f"{secrets.randbelow(1_000_000):06d}"
    db.add(EmailCode(email=data.email, purpose=data.purpose, salt=salt,
                     digest=derive(SecretStr(code), salt, ITERATIONS), issued=now))
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(429, "try_later") from None
    try:
        deliver_code(data.email, data.purpose, code)
    except HTTPException:
        rows.filter_by(salt=salt).delete()
        db.commit()
        raise
    return {"sent": True}


def verify_code(db, data, purpose):
    active = db.query(EmailCode).filter_by(email=data.email, purpose=purpose).filter(
        EmailCode.issued > int(time.time()) - 600, EmailCode.attempts < 5)
    row = active.first()
    if row:
        challenge = active.filter_by(salt=row.salt)
        digest = derive(SecretStr(data.code), row.salt, ITERATIONS)
        if hmac.compare_digest(row.digest, digest) and challenge.delete(synchronize_session=False):
            return
        challenge.update({EmailCode.attempts: EmailCode.attempts + 1}, synchronize_session=False)
        db.commit()
    raise HTTPException(400, "invalid_code")


@router.post("/reset-password", dependencies=[Depends(check_rate)])
def reset_password(data: VerifiedEmail, db: Session = Depends(get_db)):
    verify_code(db, data, "reset")
    user = db.query(Account).filter_by(email=data.email).first()
    if not user:
        raise HTTPException(400, "invalid_credentials")
    salt = secrets.token_hex(16)
    user.password_hash = f"{ITERATIONS}:{salt}:{derive(data.password, salt, ITERATIONS)}"
    db.query(AccountSession).filter_by(user_id=user.id).delete()
    db.commit()
    return {"ok": True}


@router.post("/register", status_code=201, dependencies=[Depends(check_rate)])
def register(data: Registration, request: Request, response: Response, db: Session = Depends(get_db)):
    salt = secrets.token_hex(16)
    verify_code(db, data, "register")
    user = Account(email=data.email, name=data.name, role=data.role, focus=data.focus,
                   password_hash=f"{ITERATIONS}:{salt}:{derive(data.password, salt, ITERATIONS)}")
    db.add(user)
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "email_unavailable") from None
    return issue_session(request, response, db, user)


@router.post("/login", dependencies=[Depends(check_rate)])
def login(data: Credentials, request: Request, response: Response, db: Session = Depends(get_db)):
    user = db.query(Account).filter_by(email=data.email).first()
    rounds, salt, expected = user.password_hash.split(":") if user else (ITERATIONS, DUMMY_SALT, "0"*64)
    matches = hmac.compare_digest(derive(data.password, salt, int(rounds)), expected)
    if not matches or not user:
        raise HTTPException(401, "invalid_credentials")
    return issue_session(request, response, db, user)


@router.post("/logout")
def logout(request: Request, response: Response, db: Session = Depends(get_db)):
    db.query(AccountSession).filter_by(digest=fingerprint(request.cookies.get(COOKIE, ""))).delete()
    db.commit()
    response.delete_cookie(COOKIE, path=PREFIX)
    return {"ok": True}


@router.get("/me")
def profile(user=Depends(current_user)):
    return public_profile(user)


@router.get("/entries")
def list_entries(request: Request, user=Depends(current_user), db: Session = Depends(get_db)):
    if request.headers.get("X-CropDet-Account") != user.id:
        raise HTTPException(409, "account_changed")
    rows = db.query(NotebookEntry).filter_by(user_id=user.id).filter(NotebookEntry.kind != "demo_scan").order_by(NotebookEntry.created_at.desc(), NotebookEntry.key).all()
    return [{"key": r.key, "kind": r.kind, "text": r.text, "created_at": r.created_at.isoformat() + "Z"} for r in rows]


@router.post("/entries")
def save_entry(data: Entry, request: Request, user=Depends(current_user), db: Session = Depends(get_db)):
    if request.headers.get("X-CropDet-Account") != user.id:
        raise HTTPException(409, "account_changed")
    row = NotebookEntry(user_id=user.id, key=str(data.key), kind=data.kind, text=data.text)
    db.add(row)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        previous = db.get(NotebookEntry, (user.id, str(data.key)))
        if not previous or previous.text != data.text or previous.kind != data.kind:
            raise HTTPException(409, "entry_conflict") from None
    return {"ok": True}

@router.post("/scan")
async def record_scan(request: Request, image: UploadFile = File(...), key: UUID = Form(...),
                      crop: str = Form(""), lang: str = Form("en"),
                      lat: float | None = Form(None, ge=-90, le=90),
                      lon: float | None = Form(None, ge=-180, le=180),
                      user=Depends(current_user), db: Session = Depends(get_db)):
    from agrisense.api.routers.predict import predict_crop_disease

    if request.headers.get("X-CropDet-Account") != user.id:
        raise HTTPException(409, "account_changed")
    if (lat is None) != (lon is None):
        raise HTTPException(422, "invalid_location")
    identity = (user.id, str(key))
    existing = db.get(RecordedScan, identity)
    if existing:
        return json.loads(existing.result)
    result = await predict_crop_disease(image=image, crop=crop, lang=lang, lat=None, lon=None)
    if result.status.value in {"model_unavailable", "invalid_image", "unsupported_crop"}:
        return result
    top = result.top_prediction
    text = (f"{top.crop} · {top.disease} · {top.confidence:.1%}"
            if result.is_confident and top else result.guidance_message)
    db.add(NotebookEntry(user_id=user.id, key=str(key), kind="real_scan", text=text))
    db.add(RecordedScan(user_id=user.id, key=str(key), result=result.model_dump_json(), lat=lat, lon=lon))
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        existing = db.get(RecordedScan, identity)
        if existing:
            return json.loads(existing.result)
        raise HTTPException(409, "entry_conflict") from None
    return result


@router.get("/records")
def records(request: Request, user=Depends(current_user), db: Session = Depends(get_db)):
    from agrisense.api.services.inference import inference_engine

    if request.headers.get("X-CropDet-Account") != user.id:
        raise HTTPException(409, "account_changed")
    entries = (db.query(NotebookEntry, RecordedScan).outerjoin(RecordedScan,
               (RecordedScan.user_id == NotebookEntry.user_id) & (RecordedScan.key == NotebookEntry.key))
               .filter(NotebookEntry.user_id == user.id, NotebookEntry.kind == "real_scan")
               .order_by(NotebookEntry.created_at.desc(), NotebookEntry.key))
    scans = []
    for entry, record in entries:
        result = json.loads(record.result) if record else {}
        top = result.get("top_prediction") if result.get("is_confident") else None
        scans.append({"key": entry.key, "summary": entry.text, "date": entry.created_at.isoformat() + "Z",
                      "guidance": result.get("guidance_message"), "symptoms": result.get("typical_symptoms"),
                      "status": result.get("status"), "class_id": top["class_id"] if top else None,
                      "lat": record.lat if record else None, "lon": record.lon if record else None,
                      "latency_ms": result.get("latency_ms")})
    rounds = db.query(FederatedRound).order_by(FederatedRound.round_number.desc()).all()
    return {"scans": scans, "model": inference_engine.readiness(),
            "rounds": [{"round": r.round_number, "strategy": r.strategy, "nodes": r.active_nodes,
                        "date": r.completed_at.isoformat() + "Z" if r.completed_at else None} for r in rounds]}
