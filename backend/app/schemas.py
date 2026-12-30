from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict

class DeviceRegister(BaseModel):
    device_id: str = Field(min_length=3, max_length=100)
    name: str = "Unnamed device"
    device_type: str = "generic_iot"
    asset_type: str = "meter"
    location_label: str | None = None
    capabilities: list[str] = []

class Reading(BaseModel):
    value: float
    unit: str

class TelemetryIn(BaseModel):
    device_id: str
    schema_version: int = 1
    timestamp: datetime | None = None
    device_type: str | None = None
    capabilities: list[str] = []
    readings: dict[str, Reading]
    status: str = "online"

class DeviceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    device_id: str
    name: str
    device_type: str
    asset_type: str
    location_label: str | None
    capabilities: list[str]
    is_active: bool
    last_seen: datetime | None

class LocationPositionIn(BaseModel):
    location_label: str = Field(min_length=1, max_length=200)
    latitude: float = Field(ge=-90, le=90, allow_inf_nan=False)
    longitude: float = Field(ge=-180, le=180, allow_inf_nan=False)
