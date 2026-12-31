from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Query

from ...schemas import ErrorResponse
from ...schemas.history import Statistics
from ...services import history
from ..deps import OptionalClient, SessionDep

router = APIRouter(tags=["statistics"])


@router.get(
    "/statistics",
    response_model=Statistics,
    responses={400: {"model": ErrorResponse, "description": "scope=mine needs a valid X-Client-Id header."}},
    summary="Counts for the dashboard",
    description="Totals by verdict, language and scam type, a risk score histogram and the last 14 days. "
    "`scope=mine` counts this client's saved scans and `scope=all` counts everyone's. Only counts are returned, "
    "never message text.",
)
def read_statistics(
    session: SessionDep,
    client_id: OptionalClient,
    scope: Annotated[Literal["mine", "all"], Query()] = "mine",
) -> dict:
    if scope == "mine" and not client_id:
        raise HTTPException(400, "scope=mine needs a valid X-Client-Id header.")
    return history.statistics(session, client_id if scope == "mine" else None)
