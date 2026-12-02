"""登入使用者自己的資料：目前只有收藏。"""

from __future__ import annotations

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from ..auth import current_user_id
from ..db import get_db
from ..models import Location, UserFavorite

MAX_FAVORITES = 100

router = APIRouter(prefix="/api/me", tags=["me"])


class FavoritesBody(BaseModel):
    slugs: list[str] = Field(default_factory=list)


def _read(db: Session, user_id: str) -> list[str]:
    return list(
        db.scalars(
            select(UserFavorite.location_slug)
            .where(UserFavorite.user_id == user_id)
            .order_by(UserFavorite.position, UserFavorite.created_at)
        ).all()
    )


@router.get("/favorites", response_model=FavoritesBody)
def get_favorites(user_id: str = Depends(current_user_id), db: Session = Depends(get_db)):
    return {"slugs": _read(db, user_id)}


@router.put("/favorites", response_model=FavoritesBody)
def put_favorites(
    body: FavoritesBody,
    user_id: str = Depends(current_user_id),
    db: Session = Depends(get_db),
):
    """整份取代：忽略不存在的 slug、去重（保留第一次出現的順序）、最多 100 個。"""
    existing = set(db.scalars(select(Location.slug)).all())
    seen: set[str] = set()
    slugs: list[str] = []
    for s in body.slugs:
        if s in existing and s not in seen:
            seen.add(s)
            slugs.append(s)
        if len(slugs) >= MAX_FAVORITES:
            break

    db.execute(delete(UserFavorite).where(UserFavorite.user_id == user_id))
    db.add_all(UserFavorite(user_id=user_id, location_slug=s, position=i) for i, s in enumerate(slugs))
    db.commit()
    return {"slugs": slugs}
