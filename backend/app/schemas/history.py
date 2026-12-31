"""Models for saved history and dashboard statistics."""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

from .analyze import Verdict


class SavedReason(BaseModel):
    id: str
    source: str
    severity: str
    title: str
    title_bn: str | None = Field(
        default=None, description="The Bangla title. Scans saved before it was kept have none."
    )


class HistoryItem(BaseModel):
    id: str
    created_at: datetime
    masked_text: str = Field(description="The message with phone numbers, codes, ids, emails and link paths masked.")
    verdict: Verdict
    risk_score: int
    confidence: Literal["high", "medium", "low"]
    category: str
    language: str
    reasons: list[SavedReason]
    link_count: int


class HistoryPage(BaseModel):
    items: list[HistoryItem]
    total: int
    limit: int
    offset: int


class Deleted(BaseModel):
    deleted: int


class Bucket(BaseModel):
    from_: int = Field(alias="from")
    to: int
    count: int

    model_config = {"populate_by_name": True}


class CategoryCount(BaseModel):
    id: str
    count: int


class DayCount(BaseModel):
    date: str
    total: int
    flagged: int


class Statistics(BaseModel):
    scope: Literal["mine", "all"]
    total: int
    verdicts: dict[str, int]
    average_risk: float
    languages: dict[str, int]
    categories: list[CategoryCount]
    risk_distribution: list[Bucket]
    daily: list[DayCount]
