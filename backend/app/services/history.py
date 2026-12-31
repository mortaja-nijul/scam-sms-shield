"""Saves, lists and counts scans. Every query is scoped to one client."""

from __future__ import annotations

import hashlib
import re
import uuid
from collections import Counter
from datetime import UTC, datetime, timedelta

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from ..core.config import Settings
from ..db.models import Scan
from .masking import mask_message

CLIENT_ID_RE = re.compile(r"^[A-Za-z0-9-]{16,64}$")
RISK_BUCKETS = [(0, 9), (10, 19), (20, 29), (30, 39), (40, 49), (50, 59), (60, 69), (70, 79), (80, 89), (90, 100)]


def valid_client_id(value: str | None) -> bool:
    return bool(value and CLIENT_ID_RE.match(value))


def client_hash(client_id: str) -> str:
    return hashlib.sha256(client_id.encode()).hexdigest()


def _as_utc(moment: datetime) -> datetime:
    # SQLite gives back naive datetimes; they were written in UTC.
    return moment if moment.tzinfo else moment.replace(tzinfo=UTC)


def to_record(scan: Scan) -> dict:
    return {
        "id": scan.id,
        "created_at": _as_utc(scan.created_at),
        "masked_text": scan.masked_text,
        "verdict": scan.verdict,
        "risk_score": scan.risk_score,
        "confidence": scan.confidence,
        "category": scan.category,
        "language": scan.language,
        "reasons": scan.reasons,
        "link_count": scan.link_count,
    }


def save_scan(session: Session, settings: Settings, client_id: str, text: str, result: dict) -> Scan:
    owner = client_hash(client_id)
    scan = Scan(
        id=uuid.uuid4().hex,
        client_hash=owner,
        created_at=datetime.now(UTC),
        masked_text=mask_message(text),
        verdict=result["verdict"],
        risk_score=result["risk_score"],
        confidence=result["confidence"]["level"],
        category=result["category"]["id"],
        language=result["language"]["id"],
        reasons=[
            {
                "id": r["id"],
                "source": r["source"],
                "severity": r["severity"],
                "title": r["title"]["en"],
                "title_bn": r["title"].get("bn"),
            }
            for r in result["reasons"]
        ],
        link_count=len(result["links"]),
        engine_version=result["engine_version"],
    )
    session.add(scan)
    _prune(session, settings, owner)
    session.commit()
    return scan


def _prune(session: Session, settings: Settings, owner: str) -> None:
    cutoff = datetime.now(UTC) - timedelta(days=settings.history_days)
    session.execute(delete(Scan).where(Scan.created_at < cutoff))
    session.flush()
    keep = (
        select(Scan.id)
        .where(Scan.client_hash == owner)
        .order_by(Scan.created_at.desc())
        .limit(settings.history_max_per_client)
    )
    session.execute(delete(Scan).where(Scan.client_hash == owner, Scan.id.not_in(keep)))


def list_scans(
    session: Session, client_id: str, limit: int, offset: int, verdict: str | None
) -> tuple[list[Scan], int]:
    owner = client_hash(client_id)
    query = select(Scan).where(Scan.client_hash == owner)
    count = select(func.count()).select_from(Scan).where(Scan.client_hash == owner)
    if verdict:
        query = query.where(Scan.verdict == verdict)
        count = count.where(Scan.verdict == verdict)
    rows = session.scalars(query.order_by(Scan.created_at.desc()).limit(limit).offset(offset)).all()
    return list(rows), session.scalar(count) or 0


def get_scan(session: Session, client_id: str, scan_id: str) -> Scan | None:
    return session.scalar(select(Scan).where(Scan.id == scan_id, Scan.client_hash == client_hash(client_id)))


def delete_scan(session: Session, client_id: str, scan_id: str) -> bool:
    result = session.execute(delete(Scan).where(Scan.id == scan_id, Scan.client_hash == client_hash(client_id)))
    session.commit()
    return result.rowcount > 0


def clear_scans(session: Session, client_id: str) -> int:
    result = session.execute(delete(Scan).where(Scan.client_hash == client_hash(client_id)))
    session.commit()
    return result.rowcount


def statistics(session: Session, client_id: str | None) -> dict:
    """Counts for the dashboard: for one client, or for everyone when client_id is None.

    Only counts leave this function. Message text is never part of statistics.
    """
    base = select(Scan.verdict, Scan.language, Scan.category, Scan.risk_score, Scan.created_at)
    if client_id:
        base = base.where(Scan.client_hash == client_hash(client_id))
    rows = session.execute(base).all()

    verdicts = Counter(r.verdict for r in rows)
    languages = Counter(r.language for r in rows)
    categories = Counter(r.category for r in rows if r.verdict != "SAFE")
    buckets = [0] * len(RISK_BUCKETS)
    for r in rows:
        buckets[min(r.risk_score // 10, 9)] += 1

    today = datetime.now(UTC).date()
    days = [today - timedelta(days=n) for n in range(13, -1, -1)]
    per_day = Counter(_as_utc(r.created_at).date() for r in rows)
    flagged_per_day = Counter(_as_utc(r.created_at).date() for r in rows if r.verdict != "SAFE")

    total = len(rows)
    return {
        "scope": "mine" if client_id else "all",
        "total": total,
        "verdicts": {v: verdicts.get(v, 0) for v in ("SAFE", "SUSPICIOUS", "SCAM")},
        "average_risk": round(sum(r.risk_score for r in rows) / total, 1) if total else 0.0,
        "languages": {lang: languages.get(lang, 0) for lang in ("bangla", "english", "banglish")},
        "categories": [{"id": cat, "count": n} for cat, n in categories.most_common()],
        "risk_distribution": [
            {"from": low, "to": high, "count": buckets[i]} for i, (low, high) in enumerate(RISK_BUCKETS)
        ],
        "daily": [
            {"date": d.isoformat(), "total": per_day.get(d, 0), "flagged": flagged_per_day.get(d, 0)} for d in days
        ],
    }
