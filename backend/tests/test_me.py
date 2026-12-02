"""帳號收藏：/api/me/favorites 與 Supabase JWT 驗證（HS256）。"""

import time

import jwt
import pytest
from fastapi.testclient import TestClient

from app.config import settings

SECRET = "test-secret-test-secret-test-secret-1234"


def _token(sub="user-a", *, secret=SECRET, aud="authenticated", exp_in=3600, **extra):
    payload = {"sub": sub, "aud": aud, "exp": int(time.time()) + exp_in, **extra}
    return jwt.encode(payload, secret, algorithm="HS256")


def _auth(sub="user-a", **kw):
    return {"Authorization": f"Bearer {_token(sub, **kw)}"}


@pytest.fixture(scope="module")
def client():
    from app import seed
    from app.main import app

    seed.run()
    with TestClient(app) as c:
        yield c


@pytest.fixture(autouse=True)
def configured(monkeypatch):
    monkeypatch.setattr(settings, "supabase_jwt_secret", SECRET)
    monkeypatch.setattr(settings, "supabase_url", "")


@pytest.fixture(scope="module")
def slugs(client):
    return [loc["slug"] for loc in client.get("/api/locations").json()]


def test_no_token_401(client):
    assert client.get("/api/me/favorites").status_code == 401


def test_bad_token_401(client):
    r = client.get("/api/me/favorites", headers={"Authorization": "Bearer not-a-jwt"})
    assert r.status_code == 401
    r = client.get("/api/me/favorites", headers=_auth(secret="another-secret-another-secret-12345"))
    assert r.status_code == 401


def test_expired_token_401(client):
    assert client.get("/api/me/favorites", headers=_auth(exp_in=-60)).status_code == 401


def test_wrong_audience_401(client):
    assert client.get("/api/me/favorites", headers=_auth(aud="anon")).status_code == 401


def test_wrong_issuer_401(client, monkeypatch):
    monkeypatch.setattr(settings, "supabase_url", "https://abc.supabase.co")
    assert client.get("/api/me/favorites", headers=_auth(iss="https://evil.example/auth/v1")).status_code == 401
    ok = _auth(iss="https://abc.supabase.co/auth/v1")
    assert client.get("/api/me/favorites", headers=ok).status_code == 200


def test_not_configured_503(client, monkeypatch):
    monkeypatch.setattr(settings, "supabase_jwt_secret", "")
    r = client.get("/api/me/favorites", headers=_auth())
    assert r.status_code == 503
    assert "尚未設定" in r.json()["detail"]


def test_put_then_get(client, slugs):
    want = [slugs[2], slugs[0], slugs[1]]
    r = client.put("/api/me/favorites", json={"slugs": want}, headers=_auth("put-get"))
    assert r.status_code == 200 and r.json() == {"slugs": want}
    r = client.get("/api/me/favorites", headers=_auth("put-get"))
    assert r.json() == {"slugs": want}
    # 整份取代
    client.put("/api/me/favorites", json={"slugs": [slugs[1]]}, headers=_auth("put-get"))
    assert client.get("/api/me/favorites", headers=_auth("put-get")).json() == {"slugs": [slugs[1]]}


def test_unknown_slug_ignored_and_dedup(client, slugs):
    r = client.put(
        "/api/me/favorites",
        json={"slugs": [slugs[0], "no-such-place", slugs[0], slugs[1]]},
        headers=_auth("dedup"),
    )
    assert r.json() == {"slugs": [slugs[0], slugs[1]]}


def test_limit_100(client, slugs):
    r = client.put("/api/me/favorites", json={"slugs": slugs * 20}, headers=_auth("limit"))
    assert r.status_code == 200
    assert len(r.json()["slugs"]) == len(set(slugs)) <= 100


def test_users_isolated(client, slugs):
    client.put("/api/me/favorites", json={"slugs": [slugs[0]]}, headers=_auth("iso-a"))
    client.put("/api/me/favorites", json={"slugs": [slugs[1]]}, headers=_auth("iso-b"))
    assert client.get("/api/me/favorites", headers=_auth("iso-a")).json() == {"slugs": [slugs[0]]}
    assert client.get("/api/me/favorites", headers=_auth("iso-b")).json() == {"slugs": [slugs[1]]}
    assert client.get("/api/me/favorites", headers=_auth("iso-c")).json() == {"slugs": []}


def test_health_reports_auth(client, monkeypatch):
    assert client.get("/health").json()["auth"] is True
    monkeypatch.setattr(settings, "supabase_jwt_secret", "")
    assert client.get("/health").json()["auth"] is False
