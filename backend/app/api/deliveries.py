from __future__ import annotations

from fastapi import APIRouter, Depends

from app.api.deps import get_store
from app.api.schemas import TodayDeliveries
from app.storage.json_store import JsonStore

router = APIRouter(prefix="/deliveries", tags=["deliveries"])


@router.get("/today", response_model=TodayDeliveries)
def get_today_deliveries(store: JsonStore = Depends(get_store)) -> TodayDeliveries:
    data = store.read("deliveries_today.json", default={"employee_ids": []})
    return TodayDeliveries.model_validate(data)


@router.put("/today", response_model=TodayDeliveries)
def set_today_deliveries(payload: TodayDeliveries, store: JsonStore = Depends(get_store)) -> TodayDeliveries:
    store.write("deliveries_today.json", payload.model_dump())
    return payload
