import uuid
from datetime import datetime

import main
from models import PricingRule, Trip, TripStatus


def test_estimate_with_rule_returns_positive_distance_and_price():
    rule = PricingRule(
        name="test",
        currency="USD",
        base_fare=3.0,
        per_km=1.5,
        per_min=0.25,
        avg_speed_kmh=30.0,
        is_active=True,
        created_at=datetime.utcnow(),
    )
    result = main.estimate_with_rule(
        rule,
        {"lat": 40.73061, "lng": -73.935242},
        {"lat": 40.741895, "lng": -73.989308},
    )
    assert result["currency"] == "USD"
    assert result["distance_km"] > 0
    assert result["duration_min"] > 0
    assert result["estimated_price"] > rule.base_fare


def test_trip_allowed_transitions_cover_cancel_and_complete_paths():
    requested = main.TRIP_ALLOWED[TripStatus.REQUESTED]
    assigned = main.TRIP_ALLOWED[TripStatus.ASSIGNED]
    arrived = main.TRIP_ALLOWED[TripStatus.ARRIVED]
    started = main.TRIP_ALLOWED[TripStatus.STARTED]

    assert TripStatus.ASSIGNED in requested
    assert TripStatus.CANCELED in requested
    assert TripStatus.ARRIVED in assigned
    assert TripStatus.CANCELED in assigned
    assert TripStatus.STARTED in arrived
    assert TripStatus.COMPLETED in started
