"""Request and response models for the API."""

from __future__ import annotations

from pydantic import BaseModel, Field, field_validator

MAX_CHARS = 2000


class AnalyzeRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=MAX_CHARS, description="The SMS text to check.")
    use_llm: bool = Field(True, description="Ask the optional LLM layer too, when it is configured.")

    @field_validator("message")
    @classmethod
    def not_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Message must not be empty.")
        return value


class Bilingual(BaseModel):
    en: str
    bn: str


class Reason(BaseModel):
    id: str
    source: str
    severity: str
    weight: float
    title: Bilingual
    explanation: Bilingual
    evidence: list[str]


class Highlight(BaseModel):
    start: int
    end: int
    text: str
    reason_id: str
    severity: str


class Category(BaseModel):
    id: str
    en: str
    bn: str


class Helpline(BaseModel):
    id: str
    name: str
    name_bn: str
    number: str


class Advice(BaseModel):
    en: list[str]
    bn: list[str]


class AnalyzeResponse(BaseModel):
    verdict: str
    verdict_label: Bilingual
    risk_score: int
    category: Category
    language: Category
    reasons: list[Reason]
    highlights: list[Highlight]
    advice: Advice
    helplines: list[Helpline]
    layers: dict
    privacy: Bilingual
    engine_version: str
    processing_ms: float
