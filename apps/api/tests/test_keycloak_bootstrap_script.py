from pathlib import Path


def test_keycloak_bootstrap_contains_first_and_last_names():
    script = Path(__file__).resolve().parents[3] / "scripts" / "create_users_keycloak_v6.sh"
    content = script.read_text()
    assert "CUSTOMER_FIRST_NAME" in content
    assert "CUSTOMER_LAST_NAME" in content
    assert "DRIVER_FIRST_NAME" in content
    assert "DRIVER_LAST_NAME" in content
    assert "ADMIN_FIRST_NAME" in content
    assert "ADMIN_LAST_NAME" in content
    assert "firstName" in content
    assert "lastName" in content
