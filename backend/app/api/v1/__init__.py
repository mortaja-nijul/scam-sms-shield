from fastapi import APIRouter

from . import analyze, health, history, statistics

router = APIRouter(prefix="/api/v1")
router.include_router(health.router)
router.include_router(analyze.router)
router.include_router(history.router)
router.include_router(statistics.router)
