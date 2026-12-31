from fastapi import APIRouter

from ...core.config import settings
from ...engine.analyzer import ENGINE_VERSION
from ...engine.classifier import get_classifier
from ...engine.llm import llm_status
from ...schemas import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse, summary="Is the service up and the model loaded?")
def health() -> dict:
    model = get_classifier()
    return {
        "status": "ok",
        "engine_version": ENGINE_VERSION,
        "model": {
            "loaded": True,
            "name": model.model_name,
            "setting": model.setting,
            "trained_at": model.trained_at,
            "labels": model.classes,
            "scam_types": model.scam_types,
            "scam_threshold": model.threshold,
        },
        "llm": llm_status(settings),
        "stores_message_text": False,
        "history": {
            "stores": "masked text and the result summary, only when the client asks",
            "days": settings.history_days,
            "max_per_client": settings.history_max_per_client,
        },
    }
