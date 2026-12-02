"""Supabase Auth 的 JWT 驗證。

前端登入後拿到 access token，呼叫 /api/me/* 時放在 Authorization: Bearer。
- 舊版專案（HS256）：設 SUPABASE_JWT_SECRET。
- 新版專案（ES256/RS256 非對稱金鑰）：只設 SUPABASE_URL，用 JWKS 公鑰驗。
兩個都沒設 = 登入功能關閉，回 503。
"""

from __future__ import annotations

from typing import Any, Optional

import jwt
from fastapi import HTTPException, Request

from .config import settings

_jwks_client: Optional[jwt.PyJWKClient] = None
_jwks_url: str = ""


def _get_jwks_client(url: str) -> jwt.PyJWKClient:
    # PyJWKClient 內建金鑰快取；模組層留一個，網址變了才重建
    global _jwks_client, _jwks_url
    if _jwks_client is None or _jwks_url != url:
        _jwks_client = jwt.PyJWKClient(url)
        _jwks_url = url
    return _jwks_client


def current_user_id(request: Request) -> str:
    base = settings.supabase_url.strip().rstrip("/")
    secret = settings.supabase_jwt_secret.strip()
    if not base and not secret:
        raise HTTPException(status_code=503, detail="登入功能尚未設定")

    header = request.headers.get("authorization", "")
    scheme, _, token = header.partition(" ")
    if scheme.lower() != "bearer" or not token.strip():
        raise HTTPException(status_code=401, detail="需要登入")
    token = token.strip()

    try:
        options: Any = {"require": ["exp", "sub"]}
        issuer = f"{base}/auth/v1" if base else None
        if secret:
            payload = jwt.decode(
                token, secret, algorithms=["HS256"], audience="authenticated",
                issuer=issuer, options=options,
            )
        else:
            signing_key = _get_jwks_client(f"{base}/auth/v1/.well-known/jwks.json").get_signing_key_from_jwt(token)
            payload = jwt.decode(
                token, signing_key.key, algorithms=["ES256", "RS256"], audience="authenticated",
                issuer=issuer, options=options,
            )
    except jwt.PyJWTError:
        # 含過期、簽章錯、aud/iss 不符，以及 JWKS 抓不到（PyJWKClientError 也是 PyJWTError）
        raise HTTPException(status_code=401, detail="登入已失效，請重新登入") from None

    sub = payload.get("sub")
    if not isinstance(sub, str) or not sub:
        raise HTTPException(status_code=401, detail="登入已失效，請重新登入")
    return sub
