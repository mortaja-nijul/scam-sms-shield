import os

import pytest
from fastapi.testclient import TestClient

# The suite makes many calls from one test client, so the per-minute limit is
# raised here. tests/test_limits.py checks the limit itself.
os.environ.setdefault("RATE_LIMIT_PER_MINUTE", "10000")
os.environ.setdefault("DATABASE_URL", "sqlite://")

from app.main import app  # noqa: E402


@pytest.fixture(scope="session")
def client() -> TestClient:
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def analyze(client):
    def _analyze(message: str, **extra) -> dict:
        response = client.post("/api/v1/analyze", json={"message": message, **extra})
        assert response.status_code == 200, response.text
        return response.json()

    return _analyze
