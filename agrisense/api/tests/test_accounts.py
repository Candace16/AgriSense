from uuid import uuid4

from fastapi.testclient import TestClient

from agrisense.api.main import app
from agrisense.api.db.session import SessionLocal
from agrisense.api.db.models import Account

ROOT = "/api/v1/account"
HEADERS = {"X-CropDet-Request": "1"}


def test_email_code_then_password_login(monkeypatch):
    delivered = {}
    monkeypatch.setattr("agrisense.api.routers.accounts.deliver_code",
                        lambda email, purpose, code: delivered.update({(email, purpose): code}))
    email = f"{uuid4().hex}@example.org"
    password = uuid4().hex
    with TestClient(app, headers=HEADERS) as client:
        assert client.post(ROOT + "/send-code", json={"email": email, "purpose": "register"}).is_success
        assert client.post(ROOT + "/register", json={
            "email": email, "name": "Grower", "role": "farmer", "password": password,
            "code": delivered[email, "register"],
        }).status_code == 201
        assert client.post(ROOT + "/logout").is_success
        assert client.get(ROOT + "/me").status_code == 401
        assert client.post(ROOT + "/login", json={"email": " " + email.upper() + " ", "password": password}).is_success
        assert client.get(ROOT + "/me").json()["email"] == email


def test_roles_persist_and_notebooks_are_private(monkeypatch):
    from fastapi import HTTPException
    def verify(db, data, purpose):
        if data.code != "123456":
            raise HTTPException(400, "invalid_code")
    monkeypatch.setattr("agrisense.api.routers.accounts.verify_code", verify)
    with TestClient(app, headers=HEADERS) as client:
        profiles = []
        for role in ("farmer", "agronomist", "researcher"):
            data = {"name": "Test User", "role": role, "focus": "Sample field",
                    "email": f"{uuid4().hex}@example.com", "code": "123456", "password": uuid4().hex}
            assert client.post(ROOT + "/register", json={**data, "code": "000000"}).status_code == 400
            result = client.post(ROOT + "/register", json=data)
            assert result.status_code == 201, result.text
            account = result.json()
            assert account["focus"] == data["focus"] and account["role"] == role
            assert "password" not in result.text and "httponly" in result.headers["set-cookie"].lower()
            assert client.get(ROOT + "/me").json() == account
            headers = {"X-CropDet-Account": account["id"]}
            assert client.get(ROOT + "/entries", headers=headers).json() == []
            note = {"key": str(uuid4()), "kind": "note", "text": f"Private observation for {role}"}
            for _ in range(2):
                assert client.post(ROOT + "/entries", json=note, headers=headers).status_code == 200
            if profiles:
                other_headers = {"X-CropDet-Account": profiles[0][1]["id"]}
                assert client.get(ROOT + "/entries", headers=other_headers).status_code == 409
                assert client.post(ROOT + "/entries", json=note, headers=other_headers).status_code == 409
            assert client.post(ROOT + "/logout", json={}).status_code == 200
            assert client.get(ROOT + "/entries", headers=headers).status_code == 401
            profiles.append((data, account))
        for data, account in profiles:
            credentials = {"email": data["email"].upper(), "password": data["password"]}
            assert client.post(ROOT + "/login", json=credentials).json() == account
            entries = client.get(ROOT + "/entries", headers={"X-CropDet-Account": account["id"]}).json()
            assert [r["text"] for r in entries] == [f"Private observation for {account['role']}"]
        data, _ = profiles[0]
        assert client.post(ROOT + "/register", json=data).status_code == 409
        assert client.post(ROOT + "/login", json={"email": data["email"], "password": "wrong"}).status_code == 401
        with SessionLocal() as db:
            password_hash = db.query(Account).filter_by(email=data["email"]).one().password_hash
            assert data["password"] not in password_hash
        assert client.post(ROOT + "/logout", headers={"X-CropDet-Request": "0"}).status_code == 403

def test_recorded_scans_are_private_and_retries_are_idempotent(monkeypatch):
    from agrisense.api.db.models import NotebookEntry
    from agrisense.api.schemas import PredictionClassResult, PredictionResponse
    from agrisense.api.services.inference import inference_engine

    top = PredictionClassResult(class_id="Apple___Apple_scab", crop="Apple", disease="Scab", confidence=.92)
    predicted = PredictionResponse(prediction_id="fixture", status="success", top_prediction=top, top_3=[top],
                                   is_confident=True, confidence_threshold_applied=.65,
                                   guidance_message="Check the leaf.", latency_ms=32)
    monkeypatch.setattr(inference_engine, "predict", lambda **kw: predicted)
    monkeypatch.setattr("agrisense.api.routers.accounts.verify_code", lambda *args: None)
    with TestClient(app, headers=HEADERS) as client:
        def register():
            response = client.post(ROOT + "/register", json={"name":"Grower", "role":"farmer",
                "email":f"{uuid4().hex}@example.org", "code":"123456", "password":uuid4().hex})
            assert response.status_code == 201, response.text
            return {"X-CropDet-Account": response.json()["id"]}

        owner = register()
        with SessionLocal() as db:
            for kind in ("real_scan", "demo_scan"):
                db.add(NotebookEntry(user_id=owner["X-CropDet-Account"], key=str(uuid4()), kind=kind, text=kind))
            db.commit()
        payload = {"key":str(uuid4()), "lat":0, "lon":0}
        for _ in range(2):
            response = client.post(ROOT + "/scan", headers=owner, data=payload,
                                   files={"image":("leaf.jpg", b"fixture", "image/jpeg")})
            assert response.status_code == 200, response.text
        records = client.get(ROOT + "/records", headers=owner).json()["scans"]
        assert len(records) == 2
        assert records[0]["class_id"] == top.class_id and records[0]["lat"] == 0
        assert records[1]["summary"] == "real_scan" and records[1]["class_id"] is None
        assert all(row["kind"] != "demo_scan" for row in client.get(ROOT + "/entries", headers=owner).json())
        assert client.post(ROOT + "/logout").is_success
        second = register()
        assert client.get(ROOT + "/records", headers=second).json()["scans"] == []
        assert client.get(ROOT + "/records", headers=owner).status_code == 409
