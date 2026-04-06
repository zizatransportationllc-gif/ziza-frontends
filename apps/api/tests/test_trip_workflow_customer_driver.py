import uuid
from types import SimpleNamespace

import pytest
from fastapi import HTTPException

import main
from models import TripStatus
from schemas import CompleteTripRequest


class TinyDB:
    def __init__(self, trip=None):
        self.trip = trip
        self.commits = 0

    def get(self, model, key):
        name = getattr(model, "__name__", "")
        if name == "Trip":
            return self.trip
        return None

    def commit(self):
        self.commits += 1


def test_driver_can_mark_arrived_then_started(monkeypatch):
    driver_id = uuid.uuid4()
    trip = SimpleNamespace(id=uuid.uuid4(), status=TripStatus.ASSIGNED, customer_user_id=uuid.uuid4())
    db = TinyDB(trip)
    user = SimpleNamespace(id=driver_id)
    transitions = []

    monkeypatch.setattr(main, "upsert_user", lambda db_obj, claims: user)
    monkeypatch.setattr(main, "ensure_driver_trip", lambda db_obj, driver_user_id, tid: trip)
    monkeypatch.setattr(main, "notify_user", lambda *args, **kwargs: None)

    def fake_set_trip_status(db_obj, trip_obj, actor_user_id, new_status):
        transitions.append(new_status)
        trip_obj.status = new_status

    monkeypatch.setattr(main, "set_trip_status", fake_set_trip_status)

    resp_arrived = main.driver_arrived(str(trip.id), claims={"sub": "driver"}, db=db)
    assert resp_arrived["status"] == TripStatus.ARRIVED.value
    assert transitions[-1] == TripStatus.ARRIVED

    resp_started = main.driver_start(str(trip.id), claims={"sub": "driver"}, db=db)
    assert resp_started["status"] == TripStatus.STARTED.value
    assert transitions[-1] == TripStatus.STARTED


def test_customer_completes_started_trip_with_tip(monkeypatch):
    customer_id = uuid.uuid4()
    driver_id = uuid.uuid4()
    trip = SimpleNamespace(
        id=uuid.uuid4(),
        status=TripStatus.STARTED,
        customer_user_id=customer_id,
        driver_user_id=driver_id,
        estimated_price=25.0,
        final_price=None,
        currency="USD",
    )
    db = TinyDB(trip)
    user = SimpleNamespace(id=customer_id)
    notifications = []
    audits = []

    monkeypatch.setattr(main, "upsert_user", lambda db_obj, claims: user)
    payment = SimpleNamespace(status=main.PaymentStatus.PENDING, amount=0.0, currency="USD")
    monkeypatch.setattr(main, "ensure_payment_for_trip", lambda db_obj, trip_obj: payment)
    monkeypatch.setattr(main, "safe_notify_user", lambda *args, **kwargs: notifications.append((args, kwargs)) or True)
    monkeypatch.setattr(main, "audit", lambda *args, **kwargs: audits.append((args, kwargs)))

    def fake_set_trip_status(db_obj, trip_obj, actor_user_id, new_status):
        trip_obj.status = new_status

    monkeypatch.setattr(main, "set_trip_status", fake_set_trip_status)

    resp = main.customer_complete_trip(
        str(trip.id),
        payload=CompleteTripRequest(tip=5.5),
        claims={"sub": "customer"},
        db=db,
    )
    assert resp["status"] == TripStatus.COMPLETED.value
    assert resp["final_price"] == 30.5
    assert trip.final_price == 30.5
    assert resp["paymentStatus"] == main.PaymentStatus.PENDING.value
    assert len(notifications) == 2
    assert audits


def test_customer_cannot_complete_before_started(monkeypatch):
    customer_id = uuid.uuid4()
    trip = SimpleNamespace(
        id=uuid.uuid4(),
        status=TripStatus.ASSIGNED,
        customer_user_id=customer_id,
        driver_user_id=uuid.uuid4(),
        estimated_price=20.0,
        final_price=None,
        currency="USD",
    )
    db = TinyDB(trip)
    user = SimpleNamespace(id=customer_id)
    monkeypatch.setattr(main, "upsert_user", lambda db_obj, claims: user)

    with pytest.raises(HTTPException) as exc:
        main.customer_complete_trip(str(trip.id), payload=CompleteTripRequest(tip=1.0), claims={"sub": "customer"}, db=db)
    assert exc.value.status_code == 409


def test_driver_complete_endpoint_is_blocked(monkeypatch):
    driver_id = uuid.uuid4()
    trip = SimpleNamespace(id=uuid.uuid4(), status=TripStatus.STARTED, customer_user_id=uuid.uuid4())
    db = TinyDB(trip)
    user = SimpleNamespace(id=driver_id)
    monkeypatch.setattr(main, "upsert_user", lambda db_obj, claims: user)
    monkeypatch.setattr(main, "ensure_driver_trip", lambda db_obj, driver_user_id, tid: trip)

    with pytest.raises(HTTPException) as exc:
        main.driver_complete(str(trip.id), payload=CompleteTripRequest(), claims={"sub": "driver"}, db=db)
    assert exc.value.status_code == 409
    assert "customer" in exc.value.detail.lower()


def test_customer_pay_trip_captures_payment(monkeypatch):
    customer_id = uuid.uuid4()
    trip = SimpleNamespace(
        id=uuid.uuid4(),
        status=TripStatus.COMPLETED,
        customer_user_id=customer_id,
        driver_user_id=uuid.uuid4(),
        estimated_price=20.0,
        final_price=24.0,
        pricing_snapshot={"tip_amount": 4.0, "base_amount": 20.0},
        currency="USD",
    )
    payment = SimpleNamespace(id=uuid.uuid4(), status=main.PaymentStatus.PENDING, amount=24.0, currency="USD", provider_ref=None)
    db = TinyDB(trip)
    db.add = lambda *args, **kwargs: None
    user = SimpleNamespace(id=customer_id)
    notifications = []
    audits = []

    monkeypatch.setattr(main, "upsert_user", lambda db_obj, claims: user)
    monkeypatch.setattr(main, "ensure_payment_for_trip", lambda db_obj, trip_obj: payment)
    monkeypatch.setattr(main, "safe_notify_user", lambda *args, **kwargs: notifications.append((args, kwargs)) or True)
    monkeypatch.setattr(main, "audit", lambda *args, **kwargs: audits.append((args, kwargs)))

    resp = main.customer_pay_trip(str(trip.id), claims={"sub": "customer"}, db=db)
    assert resp["payment"]["status"] == main.PaymentStatus.CAPTURED.value
    assert payment.status == main.PaymentStatus.CAPTURED
    assert notifications
    assert audits


def test_customer_cannot_pay_before_completed(monkeypatch):
    customer_id = uuid.uuid4()
    trip = SimpleNamespace(
        id=uuid.uuid4(),
        status=TripStatus.STARTED,
        customer_user_id=customer_id,
        driver_user_id=uuid.uuid4(),
        estimated_price=20.0,
        final_price=20.0,
        pricing_snapshot={},
        currency="USD",
    )
    db = TinyDB(trip)
    user = SimpleNamespace(id=customer_id)
    monkeypatch.setattr(main, "upsert_user", lambda db_obj, claims: user)

    with pytest.raises(HTTPException) as exc:
        main.customer_pay_trip(str(trip.id), claims={"sub": "customer"}, db=db)
    assert exc.value.status_code == 409
