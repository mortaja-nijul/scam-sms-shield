import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture(scope="session")
def client() -> TestClient:
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def analyze(client):
    def _analyze(message: str, **extra) -> dict:
        response = client.post("/analyze", json={"message": message, **extra})
        assert response.status_code == 200, response.text
        return response.json()

    return _analyze
