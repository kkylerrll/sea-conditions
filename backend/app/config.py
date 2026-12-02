from __future__ import annotations

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore", case_sensitive=False)

    # 不設就用專案目錄下的 SQLite 檔，零設定即可跑
    database_url: str = "sqlite:///./sea_conditions.db"

    # 中央氣象署開放資料 https://opendata.cwa.gov.tw
    cwa_api_key: str = ""

    # 有金鑰（或本機已 `ant auth login`）+ use_llm 才會呼叫 LLM
    anthropic_api_key: str = ""
    use_llm: bool = False
    llm_model: str = "claude-opus-5"

    # 回報防濫用：ip_hash = sha256(ip + salt)。正式環境請設 REPORT_SALT；沒設用固定預設值
    report_salt: str = "sea-conditions-report-salt"

    # 帳號登入（Supabase Auth）。兩個都不設 = 登入功能關閉，/api/me/* 回 503。
    # supabase_url：Project URL（驗 iss、抓 JWKS）；supabase_jwt_secret：舊版 HS256 專案才需要
    supabase_url: str = ""
    supabase_jwt_secret: str = ""

    cors_origins: str = "http://localhost:3000"

    @field_validator("database_url")
    @classmethod
    def _normalize_database_url(cls, v: str) -> str:
        # Supabase / Heroku 風格的 postgres:// 或 postgresql:// 預設會找 psycopg2，
        # 但專案裝的是 psycopg3，統一補成 postgresql+psycopg://
        for prefix in ("postgres://", "postgresql://"):
            if v.startswith(prefix):
                return "postgresql+psycopg://" + v[len(prefix):]
        return v

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


settings = Settings()
