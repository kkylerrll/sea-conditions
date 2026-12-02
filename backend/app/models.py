from __future__ import annotations

import datetime as dt
from typing import Optional

from sqlalchemy import (
    Date,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship
from sqlalchemy.types import JSON

# 注意：SQLAlchemy 在 Python 3.9 下無法解析字串化的 `str | None`，用 Optional[...] 代替。


class Base(DeclarativeBase):
    pass


class Location(Base):
    """潛點/浪點基本資料。第一層用固定清單，不做管理後台。"""

    __tablename__ = "locations"

    id: Mapped[int] = mapped_column(primary_key=True)
    slug: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(120))
    name_en: Mapped[Optional[str]] = mapped_column(String(120))
    region: Mapped[str] = mapped_column(String(60))            # 例：屏東 · 離島
    blurb: Mapped[str] = mapped_column(Text, default="")
    spots: Mapped[list] = mapped_column(JSON, default=list)     # 熱門潛點名稱，例：["花瓶石","美人洞"]
    activities: Mapped[list] = mapped_column(JSON, default=list)  # ["scuba","freedive","snorkel","surf"]
    lat: Mapped[float] = mapped_column(Float)
    lon: Mapped[float] = mapped_column(Float)

    # 資料源提示（第二步用）
    cwa_marine_zone: Mapped[Optional[str]] = mapped_column(String(40))   # CWA 沿岸海域名稱
    cwa_tide_station: Mapped[Optional[str]] = mapped_column(String(40))  # CWA 潮汐站名

    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    conditions: Mapped[list[DailyCondition]] = relationship(
        back_populates="location",
        cascade="all, delete-orphan",
        order_by="DailyCondition.date",
    )

    spots_rel: Mapped[list[Spot]] = relationship(
        back_populates="location",
        cascade="all, delete-orphan",
        order_by="Spot.sort, Spot.id",
    )

    # --- 之後預留 ---
    # comments          心得留言（純文字 + 照片，依讚數排序）


class Spot(Base):
    """地區底下的實際下水點（子潛點 / 浪點）。海況數據掛在 Location 層級，
    這裡只放靜態屬性；每個點的燈號在讀取時依 bottom / facing_deg / shelter 即時算。"""

    __tablename__ = "spots"

    id: Mapped[int] = mapped_column(primary_key=True)
    location_id: Mapped[int] = mapped_column(
        ForeignKey("locations.id", ondelete="CASCADE"), index=True
    )
    slug: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(120))
    name_en: Mapped[Optional[str]] = mapped_column(String(120))
    lat: Mapped[float] = mapped_column(Float)
    lon: Mapped[float] = mapped_column(Float)
    coord_approx: Mapped[bool] = mapped_column(default=False)  # 座標為推估（沈船、水下地形點…）

    activities: Mapped[list] = mapped_column(JSON, default=list)   # scuba / freedive / snorkel / surf
    bottom: Mapped[Optional[str]] = mapped_column(String(16))      # sand|reef|point|rivermouth|harbour|wreck|artificial|mixed
    facing_deg: Mapped[Optional[int]] = mapped_column(Integer)     # 海岸開口朝向 0–359，null=待補
    shelter: Mapped[Optional[str]] = mapped_column(String(12))     # open|semi|sheltered
    level: Mapped[Optional[str]] = mapped_column(String(12))       # beginner|intermediate|advanced
    entry: Mapped[Optional[str]] = mapped_column(String(8))        # shore|boat
    depth_min_m: Mapped[Optional[float]] = mapped_column(Float)
    depth_max_m: Mapped[Optional[float]] = mapped_column(Float)
    blurb: Mapped[str] = mapped_column(Text, default="")
    sort: Mapped[int] = mapped_column(Integer, default=0)

    location: Mapped[Location] = relationship(back_populates="spots_rel")


class DailyCondition(Base):
    """某地點某一天的海況快照，含燈號與 AI 建議。同地點同日可有多個來源。"""

    __tablename__ = "daily_conditions"
    __table_args__ = (
        UniqueConstraint("location_id", "date", "source", name="uq_condition_loc_date_source"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    location_id: Mapped[int] = mapped_column(
        ForeignKey("locations.id", ondelete="CASCADE"), index=True
    )
    date: Mapped[dt.date] = mapped_column(Date, index=True)
    source: Mapped[str] = mapped_column(String(20), default="mock")  # mock | openmeteo | cwa
    fetched_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    # 海況數據（缺就留 NULL）
    wave_height_m: Mapped[Optional[float]] = mapped_column(Float)
    wave_period_s: Mapped[Optional[float]] = mapped_column(Float)
    wave_dir: Mapped[Optional[str]] = mapped_column(String(8))      # 主波浪來向羅盤字串，例：NE（與 wind_dir 一致）
    wind_speed_ms: Mapped[Optional[float]] = mapped_column(Float)
    wind_scale: Mapped[Optional[int]] = mapped_column(Integer)      # 蒲福風級 0–12
    wind_dir: Mapped[Optional[str]] = mapped_column(String(8))      # 例：NE
    gust_ms: Mapped[Optional[float]] = mapped_column(Float)
    water_temp_c: Mapped[Optional[float]] = mapped_column(Float)
    visibility_m: Mapped[Optional[float]] = mapped_column(Float)    # 水下能見度估計（CWA 無此資料）
    tide_high: Mapped[Optional[str]] = mapped_column(String(40))    # 例："05:12 / 17:40"
    tide_low: Mapped[Optional[str]] = mapped_column(String(40))

    # 燈號。rating/rating_score/rating_reasons = 潛水值（向後相容）；
    # ratings = 依活動別的完整燈號，例：
    #   {"dive": {"rating": "...", "score": 70, "reasons": [...]},
    #    "surf": {"rating": "...", "score": 45, "reasons": [...]}}
    rating: Mapped[str] = mapped_column(String(10), default="unknown")  # green | yellow | red | unknown
    rating_score: Mapped[Optional[float]] = mapped_column(Float)        # 0–100，越高越適合
    rating_reasons: Mapped[list] = mapped_column(JSON, default=list)
    ratings: Mapped[Optional[dict]] = mapped_column(JSON)

    # 白天 4 個時段（早上/上午/下午/傍晚）的逐時彙整與各自燈號；缺逐時資料就是 NULL。
    # 形狀：[{key,label,start,end,wave_height_m,wave_period_s,wave_dir,wind_speed_ms,
    #        wind_scale,wind_dir,gust_ms,ratings:{dive:{...},surf:{...}}}, ...]
    slots: Mapped[Optional[list]] = mapped_column(JSON)

    # AI 建議（第四步）
    advice_text: Mapped[Optional[str]] = mapped_column(Text)
    advice_model: Mapped[Optional[str]] = mapped_column(String(40))

    raw: Mapped[Optional[dict]] = mapped_column(JSON)  # 原始 API payload，方便除錯與日後校正

    location: Mapped[Location] = relationship(back_populates="conditions")


class Report(Base):
    """使用者實測回報：今天下水了，實際體感好／普通／差，能見度約幾公尺。
    不存原始 IP，只存 sha256(ip + salt) 做防濫用（同人同日同地區同活動只能一筆、每日上限）。"""

    __tablename__ = "reports"
    __table_args__ = (
        UniqueConstraint("ip_hash", "location_id", "date", "activity", name="uq_report_ip_loc_date_activity"),
        Index("ix_reports_ip_hash_created_at", "ip_hash", "created_at"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    location_id: Mapped[int] = mapped_column(
        ForeignKey("locations.id", ondelete="CASCADE"), index=True
    )
    date: Mapped[dt.date] = mapped_column(Date, index=True)  # 台灣日期
    activity: Mapped[str] = mapped_column(String(8))          # dive | surf
    feeling: Mapped[str] = mapped_column(String(8))           # good | ok | bad
    visibility_m: Mapped[Optional[int]] = mapped_column(Integer)
    note: Mapped[Optional[str]] = mapped_column(String(140))
    ip_hash: Mapped[str] = mapped_column(String(64))
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    location: Mapped[Location] = relationship()


class UserFavorite(Base):
    """登入使用者的收藏。user_id 是 Supabase Auth 的 sub（uuid 字串），不建使用者表；
    position 保留使用者排的順序。"""

    __tablename__ = "user_favorites"

    user_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    location_slug: Mapped[str] = mapped_column(
        String(64), ForeignKey("locations.slug", ondelete="CASCADE"), primary_key=True
    )
    position: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
