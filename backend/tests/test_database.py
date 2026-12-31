"""Database URL handling, and the history flow on PostgreSQL when one is available.

Set TEST_POSTGRES_URL to run the PostgreSQL part, for example
postgresql://postgres@localhost:5432/shield. CI runs it against a service container.
"""

import os
import uuid

import pytest
from app.core.config import Settings
from app.db.models import Base
from app.db.session import make_engine, normalize_url
from app.services import history
from sqlalchemy import text
from sqlalchemy.orm import Session


@pytest.mark.parametrize(
    ("url", "expected"),
    [
        ("postgres://u:p@h/db", "postgresql+psycopg://u:p@h/db"),
        ("postgresql://u:p@h/db?sslmode=require", "postgresql+psycopg://u:p@h/db?sslmode=require"),
        ("postgresql+psycopg://u@h/db", "postgresql+psycopg://u@h/db"),
        ("sqlite:///x.db", "sqlite:///x.db"),
    ],
)
def test_postgres_urls_use_psycopg(url, expected):
    assert normalize_url(url) == expected


RESULT = {
    "verdict": "SCAM",
    "risk_score": 90,
    "confidence": {"level": "high"},
    "category": {"id": "otp_theft"},
    "language": {"id": "english"},
    "reasons": [
        {
            "id": "otp_request",
            "source": "rules",
            "severity": "high",
            "title": {"en": "Asks for an OTP", "bn": "ওটিপি চাওয়া হয়েছে"},
        }
    ],
    "links": [],
    "engine_version": "2.0.0",
}


@pytest.mark.skipif(not os.getenv("TEST_POSTGRES_URL"), reason="TEST_POSTGRES_URL is not set")
def test_history_works_on_postgres():
    engine = make_engine(os.environ["TEST_POSTGRES_URL"])
    Base.metadata.create_all(engine)
    client_id = f"pg-{uuid.uuid4()}"
    settings = Settings()
    try:
        with Session(engine) as session:
            saved = history.save_scan(session, settings, client_id, "Send the OTP 482910 to 01812345678", RESULT)
            rows, total = history.list_scans(session, client_id, 10, 0, None)
            assert total == 1 and rows[0].id == saved.id
            assert rows[0].masked_text == "Send the OTP [code] to [phone]"
            assert rows[0].reasons[0]["id"] == "otp_request"
            stats = history.statistics(session, client_id)
            assert stats["verdicts"]["SCAM"] == 1 and stats["daily"][-1]["flagged"] == 1
            assert history.clear_scans(session, client_id) == 1
            assert session.execute(text("select 1")).scalar() == 1
    finally:
        engine.dispose()
