"""Entry point for hosts that look for an ASGI app at the project root (Vercel)."""

from app.main import app

__all__ = ["app"]
