from uuid import uuid4

from fastapi.testclient import TestClient

from agrisense.api.main import app
from agrisense.api.db.session import SessionLocal
from agrisense.api.db.models import Account

ROOT = "/api/v1/account"
HEADERS = {"X-CropDet-Request": "1"}


def test_roles_persist_and_notebooks_are_private(monkeypatch):
    from fastapi import HTTPException
    def verify(phone, code=None):
        if code != "123456":
            raise HTTPException(400, "invalid_code")
    monkeypatch.setattr("agrisense.api.routers.accounts.verify_sms", verify)
    with TestClient(app, headers=HEADERS) as client:
        profiles = []
        for role in ("farmer", "agronomist", "researcher"):
            data = {"name": "Test User", "role": role, "focus": "Sample field",
                    "phone": f"+91{uuid4().int % 10**10:010d}", "code": "123456", "password": uuid4().hex}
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
            credentials = {"email": data["phone"].upper(), "password": data["password"]}
            assert client.post(ROOT + "/login", json=credentials).json() == account
            entries = client.get(ROOT + "/entries", headers={"X-CropDet-Account": account["id"]}).json()
            assert [r["text"] for r in entries] == [f"Private observation for {account['role']}"]
        data, _ = profiles[0]
        assert client.post(ROOT + "/register", json=data).status_code == 409
        assert client.post(ROOT + "/login", json={"email": data["phone"], "password": "wrong"}).status_code == 401
        with SessionLocal() as db:
            password_hash = db.query(Account).filter_by(email=data["phone"]).one().password_hash
            assert data["password"] not in password_hash
        assert client.post(ROOT + "/logout", headers={"X-CropDet-Request": "0"}).status_code == 403
