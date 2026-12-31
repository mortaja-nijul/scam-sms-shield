"""Request and response models for the API."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, field_validator

MAX_CHARS = 2000


Language = Literal["auto", "bangla", "english", "banglish"]
Verdict = Literal["SAFE", "SUSPICIOUS", "SCAM"]


class AnalyzeRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=MAX_CHARS, description="The SMS text to check.")
    language: Language = Field("auto", description="Detect the language (auto), or say which one the message is in.")
    use_llm: bool = Field(True, description="Ask the optional LLM layer too, when it is configured.")
    save: bool = Field(
        False,
        description="Save a masked copy and the result to this client's history. Off unless asked for, and it "
        "needs the X-Client-Id header; without it nothing is saved.",
    )

    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "message": "Congratulations! Apni 50,000 taka bKash prize jitsechen. Claim korte ei link e jan: "
                    "example-suspicious-link.com",
                    "language": "auto",
                }
            ]
        }
    }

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


class Confidence(BaseModel):
    level: Literal["high", "medium", "low"]
    note: Bilingual


class Link(BaseModel):
    url: str = Field(description="The link as written in the message. It is never opened.")
    host: str
    kind: str = Field(description="official, unknown, insecure, cheap_tld, shortener, lookalike, ip or apk")
    official: bool
    reason_id: str | None


class MlLayer(BaseModel):
    model: str
    scam_probability: float
    scam_threshold: float
    label: Literal["legitimate", "promotional", "suspicious", "scam"]
    probabilities: dict[str, float]
    scam_type: str


class RulesLayer(BaseModel):
    score: float
    fired: list[str]
    safety_signals: list[str]


class Layers(BaseModel):
    ml: MlLayer
    rules: RulesLayer
    llm: dict


class AnalyzeResponse(BaseModel):
    verdict: Verdict
    verdict_label: Bilingual
    risk_score: int = Field(ge=0, le=100)
    confidence: Confidence
    category: Category
    language: Category
    reasons: list[Reason]
    highlights: list[Highlight]
    links: list[Link]
    advice: Advice
    helplines: list[Helpline]
    layers: Layers
    privacy: Bilingual
    disclaimer: Bilingual
    engine_version: str
    processing_ms: float
    saved: bool = Field(False, description="True when a masked copy was saved to history.")
    scan_id: str | None = Field(None, description="The history id of the saved scan.")
