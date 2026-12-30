"""Runtime settings read from environment variables."""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path

try:
    from dotenv import load_dotenv

    load_dotenv(Path(__file__).resolve().parents[2] / ".env")
except ImportError:  # python-dotenv is optional at runtime
    pass

DEFAULT_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
]
VERCEL_ORIGIN_REGEX = r"https://[a-z0-9-]+\.vercel\.app"


def _list(value: str | None) -> list[str]:
    return [v.strip().rstrip("/") for v in (value or "").split(",") if v.strip()]


@dataclass(frozen=True)
class Settings:
    allowed_origins: list[str] = field(default_factory=list)
    llm_provider: str = "none"
    llm_model: str = ""
    llm_timeout: float = 12.0
    gemini_api_key: str = ""
    openai_api_key: str = ""
    anthropic_api_key: str = ""
    max_message_chars: int = 2000
    max_body_bytes: int = 16_384
    rate_limit_per_minute: int = 30
    database_url: str = "sqlite:///scam_sms_shield.db"
    history_days: int = 30
    history_max_per_client: int = 200


def load_settings() -> Settings:
    return Settings(
        allowed_origins=DEFAULT_ORIGINS + _list(os.getenv("ALLOWED_ORIGINS")),
        llm_provider=(os.getenv("LLM_PROVIDER") or "none").strip().lower(),
        llm_model=(os.getenv("LLM_MODEL") or "").strip(),
        llm_timeout=float(os.getenv("LLM_TIMEOUT_SECONDS") or 12),
        gemini_api_key=os.getenv("GEMINI_API_KEY", ""),
        openai_api_key=os.getenv("OPENAI_API_KEY", ""),
        anthropic_api_key=os.getenv("ANTHROPIC_API_KEY", ""),
        rate_limit_per_minute=int(os.getenv("RATE_LIMIT_PER_MINUTE") or 30),
        database_url=os.getenv("DATABASE_URL") or os.getenv("POSTGRES_URL") or _default_database_url(),
        history_days=int(os.getenv("HISTORY_DAYS") or 30),
        history_max_per_client=int(os.getenv("HISTORY_MAX_PER_CLIENT") or 200),
    )


def _default_database_url() -> str:
    # Serverless hosts such as Vercel only allow writes under /tmp, and each
    # running copy of the function gets its own /tmp. SQLite there is only a
    # fallback: set DATABASE_URL (or connect a Postgres store, which sets
    # POSTGRES_URL) so every copy shares one database.
    if os.getenv("VERCEL"):
        return "sqlite:////tmp/scam_sms_shield.db"
    return "sqlite:///scam_sms_shield.db"


settings = load_settings()
