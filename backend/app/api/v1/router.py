from fastapi import APIRouter

from app.api.v1.endpoints import admin_services, auth

api_router = APIRouter()
api_router.include_router(admin_services.router)
api_router.include_router(auth.router)
