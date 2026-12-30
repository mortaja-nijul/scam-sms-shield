from app.core.limits import GuardMiddleware, SlidingWindowLimiter, client_ip
from fastapi import FastAPI
from fastapi.testclient import TestClient


def make_client(limit: int = 3, max_body: int = 200, trust_proxy: bool = True) -> TestClient:
    app = FastAPI()

    @app.post("/api/v1/analyze")
    def analyze(payload: dict) -> dict:
        return {"ok": True}

    @app.post("/other")
    def other(payload: dict) -> dict:
        return {"ok": True}

    app.add_middleware(
        GuardMiddleware, max_body_bytes=max_body, limiter=SlidingWindowLimiter(limit), trust_proxy=trust_proxy
    )
    return TestClient(app)


def test_limiter_blocks_after_the_limit_and_frees_up_later():
    limiter = SlidingWindowLimiter(limit=2, window_seconds=60)
    assert limiter.check("a", now=0)[0]
    assert limiter.check("a", now=1)[0]
    allowed, remaining, retry = limiter.check("a", now=2)
    assert not allowed and remaining == 0 and retry == 58
    assert limiter.check("b", now=2)[0]  # other clients are counted apart
    assert limiter.check("a", now=61)[0]  # the first hit has left the window


def test_limiter_drops_stale_clients_when_full():
    limiter = SlidingWindowLimiter(limit=1, window_seconds=10, max_clients=2)
    limiter.check("a", now=0)
    limiter.check("b", now=0)
    assert limiter.check("c", now=20)[0]
    assert set(limiter._hits) == {"c"}


def test_api_returns_429_with_retry_after():
    client = make_client(limit=2)
    for _ in range(2):
        assert client.post("/api/v1/analyze", json={"message": "hi"}).status_code == 200
    blocked = client.post("/api/v1/analyze", json={"message": "hi"})
    assert blocked.status_code == 429
    assert int(blocked.headers["Retry-After"]) >= 1
    assert client.post("/other", json={}).status_code == 200  # only /api/v1/analyze is limited


def test_clients_behind_a_proxy_are_counted_apart():
    client = make_client(limit=1)
    assert client.post("/api/v1/analyze", json={}, headers={"x-forwarded-for": "1.1.1.1"}).status_code == 200
    assert client.post("/api/v1/analyze", json={}, headers={"x-forwarded-for": "2.2.2.2"}).status_code == 200
    assert client.post("/api/v1/analyze", json={}, headers={"x-forwarded-for": "1.1.1.1"}).status_code == 429


def test_a_made_up_forwarded_for_entry_does_not_reset_the_limit():
    # The caller can write anything before the address our proxy adds last.
    client = make_client(limit=1)
    first = client.post("/api/v1/analyze", json={}, headers={"x-forwarded-for": "5.5.5.5, 1.1.1.1"})
    second = client.post("/api/v1/analyze", json={}, headers={"x-forwarded-for": "6.6.6.6, 1.1.1.1"})
    assert first.status_code == 200 and second.status_code == 429


def test_proxy_headers_are_ignored_without_a_trusted_proxy():
    client = make_client(limit=1, trust_proxy=False)
    assert client.post("/api/v1/analyze", json={}, headers={"x-forwarded-for": "1.1.1.1"}).status_code == 200
    assert client.post("/api/v1/analyze", json={}, headers={"x-forwarded-for": "2.2.2.2"}).status_code == 429


def test_large_body_is_rejected_before_parsing():
    client = make_client(max_body=100)
    response = client.post(
        "/api/v1/analyze", content=b'{"message": "' + b"a" * 500 + b'"}', headers={"content-type": "application/json"}
    )
    assert response.status_code == 413


def test_large_body_without_length_is_rejected():
    client = make_client(max_body=100)

    def chunks():
        yield b'{"message": "'
        yield b"a" * 500
        yield b'"}'

    response = client.post("/api/v1/analyze", content=chunks(), headers={"content-type": "application/json"})
    assert response.status_code == 413


def test_client_ip_prefers_proxy_headers():
    scope = {"headers": [(b"x-real-ip", b"9.9.9.9")], "client": ("127.0.0.1", 1)}
    assert client_ip(scope) == "9.9.9.9"
    assert client_ip({"headers": [], "client": ("127.0.0.1", 1)}) == "127.0.0.1"
    assert client_ip(scope, trust_proxy=False) == "127.0.0.1"
