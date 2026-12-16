"""Account sessions and private field notebooks."""
from datetime import datetime, timedelta, timezone
import os
import httpx
import hashlib
import hmac
import secrets
import time
from threading import Lock
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.routing import APIRoute
from pydantic import BaseModel, Field, SecretStr, field_validator
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from agrisense.api.db.models import Account, AccountSession, NotebookEntry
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


class Phone(BaseModel):
    phone: str = Field(pattern=r"^\+[1-9][0-9]{7,14}$")


class VerifiedPhone(Phone):
    code: str = Field(pattern=r"^[0-9]{4,10}$")
    password: SecretStr = Field(min_length=12, max_length=256)


class Registration(VerifiedPhone):
    name: str = Field(min_length=1, max_length=80)
    role: Literal["farmer", "agronomist", "researcher"]
    focus: str = Field(max_length=120, default="")

    @field_validator("name", "focus", mode="before")
    @classmethod
    def trim(cls, value):
        return value.strip() if isinstance(value, str) else value


class Entry(BaseModel):
    key: UUID
    kind: Literal["note", "real_scan", "demo_scan", "correction"]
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


def verify_sms(phone: str, code: str | None = None):
    sid = os.getenv("TWILIO_ACCOUNT_SID")
    token = os.getenv("TWILIO_AUTH_TOKEN")
    service = os.getenv("TWILIO_VERIFY_SERVICE_SID")
    if not all((sid, token, service)):
        raise HTTPException(503, "sms_unavailable")
    action = "VerificationCheck" if code else "Verifications"
    payload = {"To": phone, **({"Code": code} if code else {"Channel": "sms"})}
    try:
        reply = httpx.post(f"https://verify.twilio.com/v2/Services/{service}/{action}",
                           data=payload, auth=(sid, token), timeout=8)
    except httpx.RequestError:
        raise HTTPException(503, "sms_unavailable") from None
    if reply.status_code == 429:
        raise HTTPException(429, "try_later")
    if code and reply.status_code in (400, 404):
        raise HTTPException(400, "invalid_code")
    if not reply.is_success:
        raise HTTPException(503, "sms_unavailable")
    if code and (reply.json().get("status") != "approved" or reply.json().get("to") != phone):
        raise HTTPException(400, "invalid_code")


@router.post("/send-code", dependencies=[Depends(check_rate)])
def send_code(data: Phone):
    verify_sms(data.phone)
    return {"sent": True}


@router.post("/reset-password", dependencies=[Depends(check_rate)])
def reset_password(data: VerifiedPhone, db: Session = Depends(get_db)):
    verify_sms(data.phone, data.code)
    user = db.query(Account).filter_by(email=data.phone).first()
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
    verify_sms(data.phone, data.code)
    user = Account(email=data.phone, name=data.name, role=data.role, focus=data.focus,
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
    rows = db.query(NotebookEntry).filter_by(user_id=user.id).order_by(NotebookEntry.created_at.desc(), NotebookEntry.key).all()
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
