"""Small, dependency-free guards for the public API.

* A cap on the request body size, checked before the JSON is parsed.
* A per-client sliding-window rate limit on POST /analyze.

The rate limit lives in memory, so each server process (or each serverless
instance on Vercel) counts on its own. That is enough to stop one client from
hammering a small free deployment. A shared store such as Redis would be the
next step for a busier service.
"""

from __future__ import annotations

import math
import threading
import time
from collections import deque

from starlette.responses import JSONResponse
from starlette.types import ASGIApp, Receive, Scope, Send


def client_ip(scope: Scope, trust_proxy: bool = True) -> str:
    """The caller's address, used only as a rate-limit key.

    Behind a proxy we trust (Vercel, Render) the proxy writes the address it saw.
    Vercel sends it as X-Real-IP. Otherwise the last X-Forwarded-For entry is the
    one our own proxy added: the entries before it come from the caller and can
    be anything, so they are never used. Without a trusted proxy the socket
    address is the only honest value.
    """
    if trust_proxy:
        headers = {k.decode("latin-1").lower(): v.decode("latin-1") for k, v in scope.get("headers", [])}
        real = headers.get("x-real-ip", "").strip()
        if real:
            return real
        hops = [hop.strip() for hop in headers.get("x-forwarded-for", "").split(",") if hop.strip()]
        if hops:
            return hops[-1]
    client = scope.get("client")
    return client[0] if client else "unknown"


TOO_LARGE = {"error": {"code": "too_large", "message": "The request body is too large.", "details": []}}


class SlidingWindowLimiter:
    def __init__(self, limit: int, window_seconds: float = 60.0, max_clients: int = 10_000) -> None:
        self.limit = limit
        self.window = window_seconds
        self.max_clients = max_clients
        self._hits: dict[str, deque[float]] = {}
        self._lock = threading.Lock()

    def check(self, key: str, now: float | None = None) -> tuple[bool, int, int]:
        """Record one hit. Returns (allowed, remaining, seconds until a slot frees)."""
        now = time.monotonic() if now is None else now
        with self._lock:
            hits = self._hits.get(key)
            if hits is None:
                if len(self._hits) >= self.max_clients:
                    self._prune(now)
                hits = self._hits.setdefault(key, deque())
            while hits and now - hits[0] >= self.window:
                hits.popleft()
            if len(hits) >= self.limit:
                retry = max(1, math.ceil(self.window - (now - hits[0])))
                return False, 0, retry
            hits.append(now)
            return True, self.limit - len(hits), 0

    def _prune(self, now: float) -> None:
        stale = [k for k, q in self._hits.items() if not q or now - q[-1] >= self.window]
        for k in stale:
            del self._hits[k]
        if len(self._hits) >= self.max_clients:  # still full: drop the oldest half
            for k in sorted(self._hits, key=lambda k: self._hits[k][-1])[: self.max_clients // 2]:
                del self._hits[k]


class GuardMiddleware:
    """Rejects oversized bodies (413) and too many /analyze calls (429)."""

    def __init__(
        self,
        app: ASGIApp,
        *,
        max_body_bytes: int,
        limiter: SlidingWindowLimiter | None,
        limited_paths: tuple[str, ...] = ("/api/v1/analyze",),
        trust_proxy: bool = True,
    ) -> None:
        self.app = app
        self.trust_proxy = trust_proxy
        self.max_body_bytes = max_body_bytes
        self.limiter = limiter
        self.limited_paths = limited_paths

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http" or scope["method"] != "POST":
            await self.app(scope, receive, send)
            return

        declared = dict(scope.get("headers", [])).get(b"content-length")
        if declared is not None and declared.isdigit() and int(declared) > self.max_body_bytes:
            await self._too_large(scope, receive, send)
            return

        if self.limiter is not None and scope["path"] in self.limited_paths:
            allowed, remaining, retry = self.limiter.check(client_ip(scope, self.trust_proxy))
            if not allowed:
                response = JSONResponse(
                    {
                        "error": {
                            "code": "rate_limited",
                            "message": "Too many checks in the last minute. Please wait a moment and try again.",
                            "details": [],
                        }
                    },
                    status_code=429,
                    headers={
                        "Retry-After": str(retry),
                        "RateLimit-Limit": str(self.limiter.limit),
                        "RateLimit-Remaining": "0",
                    },
                )
                await response(scope, receive, send)
                return

        # Count the bytes as they arrive too, for bodies sent without a length.
        received = 0
        too_large = False

        async def guarded_receive():
            nonlocal received, too_large
            message = await receive()
            if message["type"] == "http.request":
                received += len(message.get("body", b""))
                if received > self.max_body_bytes:
                    too_large = True
                    return {"type": "http.request", "body": b"", "more_body": False}
            return message

        started = False

        async def guarded_send(message):
            nonlocal started
            if too_large and not started:
                started = True
                response = JSONResponse(TOO_LARGE, status_code=413)
                await response(scope, receive, send)
                return
            if too_large:
                return
            started = True
            await send(message)

        await self.app(scope, guarded_receive, guarded_send)

    async def _too_large(self, scope: Scope, receive: Receive, send: Send) -> None:
        response = JSONResponse(TOO_LARGE, status_code=413)
        await response(scope, receive, send)
