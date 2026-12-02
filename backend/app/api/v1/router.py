from fastapi import APIRouter

from app.api.v1.endpoints import (
    admin_bookings,
    admin_services,
    admin_users,
    auth,
    bookings,
    services,
)

api_router = APIRouter()
api_router.include_router(admin_bookings.router)
api_router.include_router(admin_services.router)
api_router.include_router(admin_users.router)
api_router.include_router(auth.router)
api_router.include_router(bookings.router)
api_router.include_router(services.router)
