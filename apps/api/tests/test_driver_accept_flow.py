import uuid
from types import SimpleNamespace

import pytest

import main
from fastapi import HTTPException
from models import DriverStatus, TripStatus


class FakeResult:
    def __init__(self, rowcount: int):
        self.rowcount = rowcount


class FakeDB:
    def __init__(self, driver_profile, trip):
        self.driver_profile = driver_profile
        self.trip = trip
        self.commits = 0
        self.execute_calls = 0

    def get(self, model, key):
        name = getattr(model, "__name__", "")
        if name == "DriverProfile":
            return self.driver_profile
        if name == "Trip":
            return self.trip
        return None

    def execute(self, stmt):
        self.execute_calls += 1
        return FakeResult(1)

    def commit(self):
        self.commits += 1


@pytest.fixture
def driver_and_trip(monkeypatch):
    driver_id = uuid.uuid4()
    customer_id = uuid.uuid4()
    trip_id = uuid.uuid4()
    user = SimpleNamespace(id=driver_id)
    driver_profile = SimpleNamespace(status=DriverStatus.ACTIVE, is_online=True)
    trip = SimpleNamespace(id=trip_id, status=TripStatus.REQUESTED, customer_user_id=customer_id)
    db = FakeDB(driver_profile, trip)

    monkeypatch.setattr(main, "upsert_user", lambda db_obj, claims: user)
    calls = {"set_trip_status": 0, "audit": 0, "safe_notify": 0}

    def fake_set_trip_status(db_obj, trip_obj, actor_user_id, new_status):
        calls["set_trip_status"] += 1
        trip_obj.status = new_status

    def fake_audit(db_obj, actor_user_id, action, entity_type, entity_id, meta=None):
        calls["audit"] += 1

    def fake_safe_notify(db_obj, user_id, notif_type, title, body, meta=None):
        calls["safe_notify"] += 1
        return True

    monkeypatch.setattr(main, "set_trip_status", fake_set_trip_status)
    monkeypatch.setattr(main, "audit", fake_audit)
    monkeypatch.setattr(main, "safe_notify_user", fake_safe_notify)
    return db, user, trip, calls


def test_driver_accept_returns_assigned_and_sends_side_effects(driver_and_trip):
    db, user, trip, calls = driver_and_trip
    resp = main.driver_accept(str(trip.id), claims={"sub": "driver"}, db=db)
    assert resp["tripId"] == str(trip.id)
    assert resp["status"] == TripStatus.ASSIGNED.value
    assert calls["set_trip_status"] == 1
    assert calls["audit"] == 1
    assert calls["safe_notify"] == 2


def test_driver_accept_survives_notification_failure(driver_and_trip, monkeypatch):
    db, user, trip, calls = driver_and_trip

    def broken_notify(*args, **kwargs):
        raise RuntimeError("boom")

    monkeypatch.setattr(main, "safe_notify_user", broken_notify)
    resp = main.driver_accept(str(trip.id), claims={"sub": "driver"}, db=db)
    assert resp["tripId"] == str(trip.id)
    assert resp["status"] == TripStatus.ASSIGNED.value


def test_driver_accept_requires_online_driver(monkeypatch):
    driver_id = uuid.uuid4()
    user = SimpleNamespace(id=driver_id)
    driver_profile = SimpleNamespace(status=DriverStatus.ACTIVE, is_online=False)
    trip = SimpleNamespace(id=uuid.uuid4(), status=TripStatus.REQUESTED, customer_user_id=uuid.uuid4())
    db = FakeDB(driver_profile, trip)
    monkeypatch.setattr(main, "upsert_user", lambda db_obj, claims: user)

    with pytest.raises(HTTPException) as exc:
        main.driver_accept(str(trip.id), claims={"sub": "driver"}, db=db)
    assert exc.value.status_code == 400
    assert "online" in exc.value.detail.lower()
