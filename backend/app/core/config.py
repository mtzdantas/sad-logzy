from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from pydantic import BaseModel


class Settings(BaseModel):
    app_name: str = "Logzy API"
    api_prefix: str = "/api"
    data_dir: Path = Path(__file__).resolve().parents[2] / "data"
    osrm_url: str = "https://router.project-osrm.org"
    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]


@lru_cache
def get_settings() -> Settings:
    # Env vars can override via pydantic if we add BaseSettings.
    # Keeping minimal: we allow overriding DATA_DIR through LOGZY_DATA_DIR.
    import os

    data_dir = os.getenv("LOGZY_DATA_DIR")
    osrm_url = os.getenv("LOGZY_OSRM_URL")
    settings = Settings()
    if data_dir:
        settings.data_dir = Path(data_dir)
    if osrm_url:
        settings.osrm_url = osrm_url
    return settings
