from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, Response

from ...schemas import ErrorResponse
from ...schemas.analyze import Verdict
from ...schemas.history import Deleted, HistoryItem, HistoryPage
from ...services import history
from ..deps import RequiredClient, SessionDep

router = APIRouter(tags=["history"])

NEEDS_CLIENT = {400: {"model": ErrorResponse, "description": "The X-Client-Id header is missing or not valid."}}
NOT_FOUND = {404: {"model": ErrorResponse, "description": "No saved scan with this id for this client."}}


@router.get("/history", response_model=HistoryPage, responses=NEEDS_CLIENT, summary="List this client's saved scans")
def list_history(
    session: SessionDep,
    client_id: RequiredClient,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
    verdict: Verdict | None = None,
) -> dict:
    rows, total = history.list_scans(session, client_id, limit, offset, verdict)
    return {"items": [history.to_record(r) for r in rows], "total": total, "limit": limit, "offset": offset}


@router.get(
    "/history/{scan_id}",
    response_model=HistoryItem,
    responses={**NEEDS_CLIENT, **NOT_FOUND},
    summary="Read one saved scan",
)
def read_history_item(scan_id: str, session: SessionDep, client_id: RequiredClient) -> dict:
    scan = history.get_scan(session, client_id, scan_id)
    if not scan:
        raise HTTPException(404, "No saved scan with this id.")
    return history.to_record(scan)


@router.delete(
    "/history/{scan_id}",
    status_code=204,
    responses={**NEEDS_CLIENT, **NOT_FOUND},
    summary="Delete one saved scan",
)
def delete_history_item(scan_id: str, session: SessionDep, client_id: RequiredClient) -> Response:
    if not history.delete_scan(session, client_id, scan_id):
        raise HTTPException(404, "No saved scan with this id.")
    return Response(status_code=204)


@router.delete("/history", response_model=Deleted, responses=NEEDS_CLIENT, summary="Delete all of this client's scans")
def clear_history(session: SessionDep, client_id: RequiredClient) -> dict:
    return {"deleted": history.clear_scans(session, client_id)}
