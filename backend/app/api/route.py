from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from app.api.deps import get_store
from app.api.schemas import Center, Employee, RouteComputeRequest, RouteComputeResponse
from app.core.config import get_settings
from app.services.routing import compute_route
from app.storage.json_store import JsonStore

router = APIRouter(prefix="/route", tags=["route"])


@router.post("/compute", response_model=RouteComputeResponse)
def compute(payload: RouteComputeRequest, store: JsonStore = Depends(get_store)) -> RouteComputeResponse:
    settings = get_settings()
    center_raw = store.read(
        "center.json",
        default={"address": "", "location": {"lat": -23.5505, "lng": -46.6333}},
    )
    center = Center.model_validate(center_raw)

    employees_raw = store.read("employees.json", default=[])
    employees_all = [Employee.model_validate(item) for item in employees_raw]

    if payload.employee_ids is None:
        today = store.read("deliveries_today.json", default={"employee_ids": []})
        employee_ids = list(today.get("employee_ids", []))
    else:
        employee_ids = payload.employee_ids

    selected = [e for e in employees_all if e.id in set(employee_ids)]

    if not selected:
        raise HTTPException(status_code=400, detail="No employees selected for route")

    return compute_route(center=center, employees=selected, osrm_url=settings.osrm_url)
