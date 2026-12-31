"""FastAPI app for Scam SMS Shield (version 2)."""

from __future__ import annotations

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .api.v1 import router as v1_router
from .core import errors
from .core.config import settings
from .core.headers import SecurityHeadersMiddleware
from .core.limits import GuardMiddleware, SlidingWindowLimiter
from .core.logging import AccessLogMiddleware
from .db.session import get_engine
from .engine.analyzer import ENGINE_VERSION
from .engine.classifier import get_classifier

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    # Load the model once at boot so the first request is fast.
    get_classifier()
    get_engine()  # creates the tables when they are missing
    yield


app = FastAPI(
    lifespan=lifespan,
    title="Scam SMS Shield API",
    description="Checks Bangla, English and Banglish SMS for bKash, Nagad, Rocket, bank and OTP scams, and "
    "explains why. This is an AI-assisted check, not a guarantee.\n\n"
    "**Limits:** a message can be up to 2,000 characters, a request body up to 16 KB, and each client can make "
    f"{settings.rate_limit_per_minute} `/api/v1/analyze` calls a minute (HTTP 429 with `Retry-After` after that).\n\n"
    '**Errors** always look like `{"error": {"code", "message", "details"}}`.\n\n'
    "**History** is kept per browser with the `X-Client-Id` header. Only a masked copy of the message is saved, "
    f"for {settings.history_days} days at most.",
    version=ENGINE_VERSION,
)
errors.install(app)
app.include_router(v1_router)

app.add_middleware(
    GuardMiddleware,
    max_body_bytes=settings.max_body_bytes,
    limiter=SlidingWindowLimiter(settings.rate_limit_per_minute) if settings.rate_limit_per_minute > 0 else None,
    trust_proxy=settings.trust_proxy_headers,
)
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(AccessLogMiddleware)
# CORS is added last so it wraps everything, and even a 413 or 429 reaches the
# browser with the right headers.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_origin_regex=settings.allowed_origin_regex,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "X-Client-Id"],
    expose_headers=["Retry-After"],
    max_age=600,
)


@app.get("/", include_in_schema=False)
def root() -> dict:
    return {
        "name": "Scam SMS Shield API",
        "version": ENGINE_VERSION,
        "docs": "/docs",
        "redoc": "/redoc",
        "openapi": "/openapi.json",
        "health": "/api/v1/health",
        "analyze": "POST /api/v1/analyze",
        "history": "GET /api/v1/history",
        "statistics": "GET /api/v1/statistics",
    }
