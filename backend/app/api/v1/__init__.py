from fastapi import APIRouter

from . import analyze, health

router = APIRouter(prefix="/api/v1")
router.include_router(health.router)
router.include_router(analyze.router)
