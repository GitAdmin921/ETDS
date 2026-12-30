from datetime import datetime, timezone
import secrets
from fastapi import APIRouter, Depends, HTTPException, Header
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.core.database import get_db
from app.core.config import settings
from app.core.security import verify_password, hash_password, token_for, current_user, admin_user
from app.models import User, Device, Telemetry, Alert
from app.schemas import DeviceRegister, TelemetryIn, DeviceOut, LocationPositionIn
from app.services.detection import inspect_readings
from app.services.live import live
from app.services.locations import list_locations, save_location

router = APIRouter(prefix="/api")

@router.get("/map/locations")
def map_locations(db: Session = Depends(get_db), user=Depends(current_user)):
    return list_locations(db)

@router.put("/map/locations")
def save_map_location(payload: LocationPositionIn, db: Session = Depends(get_db),
                      user=Depends(current_user)):
    return save_location(payload, db)

@router.post("/auth/login")
def login(form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == form.username).first()
    if not user or not verify_password(form.password, user.password_hash) or not user.is_active:
        raise HTTPException(401, "Incorrect username or password")
    return {"access_token": token_for(user.username), "token_type": "bearer",
            "user": {"username": user.username, "role": user.role}}

@router.get("/auth/me")
def me(user=Depends(current_user)):
    return {"username": user.username, "role": user.role}

@router.get("/dashboard/summary")
def summary(db: Session = Depends(get_db), user=Depends(current_user)):
    total = db.query(Device).filter(Device.is_active.is_(True)).count()
    reporting = db.query(Device).filter(Device.is_active.is_(True), Device.last_seen.is_not(None)).count()
    opened = db.query(Alert).filter(Alert.status == "open").count()
    critical = db.query(Alert).filter(Alert.status == "open", Alert.severity == "critical").count()
    latest = db.query(Telemetry).order_by(desc(Telemetry.timestamp)).first()
    return {"total_devices": total, "reporting_devices": reporting, "open_alerts": opened,
            "critical_alerts": critical, "latest_reading_at": latest.timestamp.isoformat() if latest else None}

@router.get("/devices", response_model=list[DeviceOut])
def devices(db: Session = Depends(get_db), user=Depends(current_user)):
    return db.query(Device).order_by(Device.device_id).all()

@router.post("/devices/register")
def register(payload: DeviceRegister, x_registration_key: str = Header(default=""),
             db: Session = Depends(get_db), user=Depends(admin_user)):
    if not secrets.compare_digest(x_registration_key, settings.device_registration_key):
        raise HTTPException(403, "Invalid device registration key")
    if db.query(Device).filter(Device.device_id == payload.device_id).first():
        raise HTTPException(409, "Device ID already exists")
    raw_key = secrets.token_urlsafe(32)
    device = Device(**payload.model_dump(), api_key_hash=hash_password(raw_key))
    db.add(device); db.commit(); db.refresh(device)
    return {"device": DeviceOut.model_validate(device), "device_api_key": raw_key,
            "warning": "Copy this key now; it is shown only once."}

@router.get("/alerts")
def alerts(db: Session = Depends(get_db), user=Depends(current_user)):
    rows = db.query(Alert).order_by(desc(Alert.created_at)).limit(150).all()
    return [{"id": a.id, "device_id": a.device_id, "category": a.category,
             "severity": a.severity, "title": a.title, "description": a.description,
             "status": a.status, "created_at": a.created_at.isoformat()} for a in rows]

@router.post("/alerts/{alert_id}/{action}")
def update_alert(alert_id: int, action: str, db: Session = Depends(get_db), user=Depends(current_user)):
    if action not in ("acknowledge", "resolve"):
        raise HTTPException(400, "Action must be acknowledge or resolve")
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert: raise HTTPException(404, "Alert not found")
    alert.status = "acknowledged" if action == "acknowledge" else "resolved"
    if action == "resolve": alert.resolved_at = datetime.now(timezone.utc)
    db.commit()
    return {"ok": True, "status": alert.status}

@router.get("/telemetry")
def telemetry(device_id: str | None = None, limit: int = 50,
              db: Session = Depends(get_db), user=Depends(current_user)):
    q = db.query(Telemetry)
    if device_id: q = q.filter(Telemetry.device_id == device_id)
    rows = q.order_by(desc(Telemetry.timestamp)).limit(max(1, min(limit, 500))).all()
    return [{"id": r.id, "device_id": r.device_id, "timestamp": r.timestamp.isoformat(),
             "readings": r.readings} for r in rows]

@router.post("/ingest/telemetry")
async def ingest(payload: TelemetryIn, x_device_key: str = Header(default=""),
                 db: Session = Depends(get_db)):
    device = db.query(Device).filter(Device.device_id == payload.device_id, Device.is_active.is_(True)).first()
    if not device or not verify_password(x_device_key, device.api_key_hash):
        raise HTTPException(401, "Unknown device or invalid device key")
    if payload.schema_version != 1:
        raise HTTPException(422, "Unsupported schema_version")
    caps = set(payload.capabilities or payload.readings.keys())
    device.capabilities = sorted(set(device.capabilities or []).union(caps))
    device.last_seen = datetime.now(timezone.utc)
    if payload.device_type: device.device_type = payload.device_type
    stamp = payload.timestamp or datetime.now(timezone.utc)
    readings = {k: v.model_dump() for k, v in payload.readings.items()}
    db.add(Telemetry(device_id=device.device_id, timestamp=stamp,
                     readings=readings, raw_payload=payload.model_dump(mode="json")))
    made = []
    for event in inspect_readings(readings):
        a = Alert(device_id=device.device_id, **event)
        db.add(a); made.append(a)
    db.commit()
    await live.broadcast({"type": "telemetry", "device_id": device.device_id,
        "timestamp": stamp.isoformat(), "readings": readings, "capabilities": device.capabilities})
    for a in made:
        await live.broadcast({"type": "alert", "alert": {"id": a.id, "title": a.title,
            "severity": a.severity, "category": a.category, "status": a.status}})
    return {"accepted": True, "device_id": device.device_id,
            "capabilities": device.capabilities, "alerts_created": len(made)}

@router.get("/health")
def health():
    return {"status": "ok", "service": "etds-api"}
