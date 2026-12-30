from fastapi import APIRouter

from ...core.config import settings
from ...engine.analyzer import analyze
from ...schemas import AnalyzeRequest, AnalyzeResponse, ErrorResponse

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
    "and explains the verdict. Links in the message are read as text and never opened.",
)
def analyze_sms(request: AnalyzeRequest) -> dict:
    return analyze(request.message, settings, use_llm=request.use_llm, language=request.language)
