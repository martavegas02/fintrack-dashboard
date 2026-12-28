from fastapi.testclient import TestClient

import app.api.routes.auth as auth_module
from app.core.security import hash_password
from app.db.database import SessionLocal
from app.main import app
from app.models.category import Category
from app.models.user import User


def _clear_users(*emails: str):
    if not emails:
        return

    db = SessionLocal()
    try:
        db.query(User).filter(User.email.in_(emails)).delete(synchronize_session=False)
        db.commit()
    finally:
        db.close()


def test_demo_login_success():
    _clear_users("demo@fintrack.app")

    db = SessionLocal()
    try:
        db.add(User(email="demo@fintrack.app", password_hash=hash_password("password123")))
        db.commit()
    finally:
        db.close()

    with TestClient(app) as client:
        response = client.post(
            "/auth/login",
            data={"username": "demo@fintrack.app", "password": "password123"},
        )

    assert response.status_code == 200
    payload = response.json()
    assert payload["token_type"] == "bearer"
    assert "access_token" in payload


def test_register_user_works():
    email = "newuser-unique@fintrack.app"
    _clear_users(email)

    with TestClient(app) as client:
        response = client.post(
            "/auth/register",
            json={"email": email, "password": "password123"},
        )

    assert response.status_code == 200
    payload = response.json()
    assert payload["email"] == email


def test_google_login_success(monkeypatch):
    email = "google-user@fintrack.app"
    _clear_users(email)
    monkeypatch.setattr(auth_module, "GOOGLE_CLIENT_ID", "test-google-client")

    def fake_verify(token, request, client_id):
        assert token == "google-credential"
        assert client_id == "test-google-client"
        return {"email": email, "aud": client_id}

    monkeypatch.setattr(auth_module.id_token, "verify_oauth2_token", fake_verify)

    with TestClient(app) as client:
        response = client.post(
            "/auth/google",
            json={"credential": "google-credential"},
        )

    assert response.status_code == 200
    payload = response.json()
    assert payload["token_type"] == "bearer"
    assert payload["user"]["email"] == email

    db = SessionLocal()
    try:
        categories = db.query(Category).filter(Category.user_id == payload["user"]["id"]).all()
        assert len(categories) > 0
    finally:
        db.close()


def test_demo_login_without_password():
    with TestClient(app) as client:
        response = client.post("/auth/demo")
        assert response.status_code == 200
        payload = response.json()
        assert payload["user"]["email"] == "demo@fintrack.app"

        transactions = client.get(
            "/api/transactions",
            headers={"Authorization": f"Bearer {payload['access_token']}"},
        )

    assert transactions.status_code == 200
    assert len(transactions.json()) > 0
