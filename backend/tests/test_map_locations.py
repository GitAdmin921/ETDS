import unittest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from pydantic import ValidationError
from app.core.database import Base
from app.services.locations import list_locations, save_location
from app.schemas import LocationPositionIn


class MapLocationTests(unittest.TestCase):
    def test_save_and_update(self):
        engine = create_engine("sqlite:///:memory:")
        Base.metadata.create_all(engine)
        with Session(engine) as db:
            first = LocationPositionIn(location_label="North", latitude=12.1, longitude=77.1)
            save_location(first, db)
            second = LocationPositionIn(location_label="North", latitude=12.2, longitude=77.2)
            save_location(second, db)
            self.assertEqual(list_locations(db), [second.model_dump()])
        engine.dispose()

    def test_coordinate_bounds(self):
        with self.assertRaises(ValidationError):
            LocationPositionIn(location_label="North", latitude=91, longitude=0)


if __name__ == "__main__":
    unittest.main()
