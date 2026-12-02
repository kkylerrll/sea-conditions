from __future__ import annotations

import logging
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, select

from .config import settings
from .db import SessionLocal
from .migrate import run_migrations
from .models import Location
from .routers import conditions, locations, me

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
logging.getLogger("httpx").setLevel(logging.WARNING)
log = logging.getLogger("app")

app = FastAPI(title="海況去不去 API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(locations.router)
app.include_router(conditions.router)
app.include_router(me.router)


@app.on_event("startup")
def _startup() -> None:
    # 跑遷移把 schema 帶到最新（正式環境 Docker CMD 已先跑過一次，這裡是本機直跑 uvicorn 的保險）；
    # 若完全沒有地點資料，自動 seed 一次，避免第一次打開是空的
    run_migrations()
    db = SessionLocal()
    try:
        count = db.scalar(select(func.count()).select_from(Location)) or 0
        if count == 0:
            log.info("資料庫沒有潛點，執行首次 seed…")
            from .seed import run as seed_run

            seed_run()
    finally:
        db.close()


@app.get("/")
def root() -> dict:
    return {"name": "海況去不去 API", "docs": "/docs", "health": "/health"}


@app.get("/health")
def health() -> dict:
    dialect = settings.database_url.split("://", 1)[0].split("+", 1)[0]
    # Render 部署時注入 RENDER_GIT_COMMIT；部署後比對它確認新版本真的上線
    commit = os.environ.get("RENDER_GIT_COMMIT", "")[:7] or None
    return {
        "status": "ok",
        "llm": settings.use_llm, "db": dialect, "commit": commit,
        "auth": bool(settings.supabase_url or settings.supabase_jwt_secret),
    }
