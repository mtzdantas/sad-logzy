from __future__ import annotations

from fastapi import APIRouter, Depends

from app.api.deps import get_store
from app.api.schemas import Center, CenterUpdate
from app.storage.json_store import JsonStore

router = APIRouter(prefix="/center", tags=["center"])


@router.get("", response_model=Center)
def get_center(store: JsonStore = Depends(get_store)) -> Center:
    data = store.read(
        "center.json",
        default={"address": "", "location": {"lat": -23.5505, "lng": -46.6333}},
    )
    return Center.model_validate(data)


@router.put("", response_model=Center)
def set_center(payload: CenterUpdate, store: JsonStore = Depends(get_store)) -> Center:
    center = Center(**payload.model_dump())
    store.write("center.json", center.model_dump())
    return center
