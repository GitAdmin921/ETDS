from sqlalchemy.orm import Session
from app.models import LocationPosition
from app.schemas import LocationPositionIn


def list_locations(db: Session):
    return [{"location_label": p.location_label, "latitude": p.latitude, "longitude": p.longitude}
            for p in db.query(LocationPosition).all()]


def save_location(payload: LocationPositionIn, db: Session):
    position = db.get(LocationPosition, payload.location_label)
    if position is None:
        position = LocationPosition(location_label=payload.location_label)
        db.add(position)
    position.latitude = payload.latitude
    position.longitude = payload.longitude
    db.commit()
    return payload.model_dump()
