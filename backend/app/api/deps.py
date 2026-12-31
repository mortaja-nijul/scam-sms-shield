"""Shared request dependencies."""

from __future__ import annotations

from typing import Annotated

from fastapi import Depends, Header, HTTPException
from sqlalchemy.orm import Session

from ..db.session import get_session
from ..services.history import valid_client_id

SessionDep = Annotated[Session, Depends(get_session)]

CLIENT_HEADER_HELP = (
    "A random id the browser makes once and keeps (16 to 64 letters, digits or dashes). The server stores only "
    "a SHA-256 of it, to keep each browser's history apart."
)


def optional_client_id(x_client_id: Annotated[str | None, Header(description=CLIENT_HEADER_HELP)] = None) -> str | None:
    return x_client_id if valid_client_id(x_client_id) else None


def required_client_id(x_client_id: Annotated[str | None, Header(description=CLIENT_HEADER_HELP)] = None) -> str:
    if not valid_client_id(x_client_id):
        raise HTTPException(400, "Send an X-Client-Id header of 16 to 64 letters, digits or dashes.")
    return x_client_id


OptionalClient = Annotated[str | None, Depends(optional_client_id)]
RequiredClient = Annotated[str, Depends(required_client_id)]
