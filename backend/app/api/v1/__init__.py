"""
API v1 router initialization.
"""

from app.api.v1 import models, rag, tasks
from fastapi import APIRouter

api_router = APIRouter()

# Include sub-routers
api_router.include_router(tasks.router)
api_router.include_router(rag.router)
api_router.include_router(models.router, prefix="/llm", tags=["models"])
