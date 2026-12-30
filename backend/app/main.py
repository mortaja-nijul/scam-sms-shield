"""FastAPI app for Scam SMS Shield (Bangladesh Edition)."""

from __future__ import annotations

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import VERCEL_ORIGIN_REGEX, settings
from .engine.analyzer import ENGINE_VERSION, analyze
from .engine.classifier import get_classifier
from .engine.llm import llm_status
from .limits import GuardMiddleware, SlidingWindowLimiter
from .schemas import AnalyzeRequest, AnalyzeResponse

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    # Load the model once at boot so the first request is fast.
    get_classifier()
    yield


app = FastAPI(
    lifespan=lifespan,
    title="Scam SMS Shield API",
    description="Checks Bangla, English and Banglish SMS for bKash, Nagad, Rocket, bank and OTP scams. "
    "Messages are analyzed in memory and never stored.\n\n"
    "Limits: a message can be up to 2,000 characters, and each client can make "
    f"{settings.rate_limit_per_minute} `/analyze` calls a minute (HTTP 429 with `Retry-After` after that).",
    version=ENGINE_VERSION,
)

app.add_middleware(
    GuardMiddleware,
    max_body_bytes=settings.max_body_bytes,
    limiter=SlidingWindowLimiter(settings.rate_limit_per_minute) if settings.rate_limit_per_minute > 0 else None,
)
# CORS is added last so it wraps everything, and even a 413 or 429 reaches the
# browser with the right headers.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_origin_regex=VERCEL_ORIGIN_REGEX,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
    expose_headers=["Retry-After"],
    max_age=600,
)


@app.get("/")
def root() -> dict:
    return {
        "name": "Scam SMS Shield API",
        "docs": "/docs",
        "redoc": "/redoc",
        "openapi": "/openapi.json",
        "health": "/health",
        "analyze": "POST /analyze",
    }


@app.get("/health")
def health() -> dict:
    model = get_classifier()
    return {
        "status": "ok",
        "engine_version": ENGINE_VERSION,
        "model": {"loaded": True, "trained_at": model.trained_at, "classes": model.classes},
        "llm": llm_status(settings),
        "stores_messages": False,
    }


@app.post("/analyze", response_model=AnalyzeResponse)
def analyze_sms(request: AnalyzeRequest) -> dict:
    # Nothing about the message is logged or saved.
    return analyze(request.message, settings, use_llm=request.use_llm)
