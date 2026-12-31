from fastapi import APIRouter

from ...core.config import settings
from ...engine.analyzer import analyze
from ...engine.catalog import SAVED_PRIVACY_NOTE
from ...schemas import AnalyzeRequest, AnalyzeResponse, ErrorResponse
from ...services import history
from ..deps import OptionalClient, SessionDep

router = APIRouter(tags=["analyze"])

ERRORS = {
    413: {"model": ErrorResponse, "description": "The request body is larger than 16 KB."},
    422: {"model": ErrorResponse, "description": "The message is empty, too long or not text."},
    429: {"model": ErrorResponse, "description": "Too many checks from this client in the last minute."},
}


@router.post(
    "/analyze",
    response_model=AnalyzeResponse,
    responses=ERRORS,
    summary="Check one SMS for scam signs",
    description="Runs the ML model and the rule engine (and the LLM layer when it is configured) on the message "
    "and explains the verdict. Links in the message are read as text and never opened. With an X-Client-Id header "
    "and `save` set to true, a masked copy and the result are saved to that client's history.",
)
def analyze_sms(request: AnalyzeRequest, session: SessionDep, client_id: OptionalClient) -> dict:
    result = analyze(request.message, settings, use_llm=request.use_llm, language=request.language)
    if request.save and client_id:
        scan = history.save_scan(session, settings, client_id, request.message, result)
        result.update(saved=True, scan_id=scan.id, privacy=SAVED_PRIVACY_NOTE)
    return result
