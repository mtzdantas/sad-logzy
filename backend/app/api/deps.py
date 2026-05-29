from __future__ import annotations

from fastapi import Depends

from app.core.config import Settings, get_settings
from app.storage.json_store import JsonStore


def get_store(settings: Settings = Depends(get_settings)) -> JsonStore:
    settings.data_dir.mkdir(parents=True, exist_ok=True)
    return JsonStore(base_dir=settings.data_dir)
