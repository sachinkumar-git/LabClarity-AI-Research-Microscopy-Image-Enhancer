"""Unauthenticated liveness probe (used by start scripts and monitoring). Returns only a status word: version,
device and ML-stack details are available to the authenticated gateway via /v1/models."""
from fastapi import APIRouter

router = APIRouter(tags=["health"])


@router.get("/health")
def health() -> dict:
    return {"success": True, "data": {"status": "ok"}}
