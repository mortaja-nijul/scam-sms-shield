"""Shapes shared by every endpoint."""

from __future__ import annotations

from pydantic import BaseModel, Field


class ErrorBody(BaseModel):
    code: str = Field(description="A short machine-readable code, such as validation_error or rate_limited.")
    message: str
    details: list[dict] = Field(default_factory=list)


class ErrorResponse(BaseModel):
    error: ErrorBody


class HealthModel(BaseModel):
    loaded: bool
    name: str
    setting: str
    trained_at: str
    labels: list[str]
    scam_types: list[str]
    scam_threshold: float


class HealthResponse(BaseModel):
    status: str
    engine_version: str
    model: HealthModel
    llm: dict
    stores_message_text: bool
    history: dict
