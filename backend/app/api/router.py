from __future__ import annotations

from fastapi import APIRouter

from app.api import center, deliveries, employees, route

api_router = APIRouter()
api_router.include_router(employees.router)
api_router.include_router(center.router)
api_router.include_router(deliveries.router)
api_router.include_router(route.router)
