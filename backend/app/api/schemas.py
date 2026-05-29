from __future__ import annotations

from typing import Annotated

from pydantic import BaseModel, Field


class LatLng(BaseModel):
    lat: float
    lng: float


class EmployeeCreate(BaseModel):
    name: Annotated[str, Field(min_length=1, max_length=120)]
    address: str = ""
    location: LatLng


class Employee(EmployeeCreate):
    id: str


class CenterUpdate(BaseModel):
    address: str = ""
    location: LatLng


class Center(BaseModel):
    address: str = ""
    location: LatLng


class TodayDeliveries(BaseModel):
    employee_ids: list[str] = []


class RouteComputeRequest(BaseModel):
    employee_ids: list[str] | None = None


class RouteStop(BaseModel):
    id: str
    name: str
    location: LatLng


class RouteComputeResponse(BaseModel):
    stops: list[RouteStop]
    polyline: list[LatLng]
    total_distance_km: float
    estimated_time_min: float
