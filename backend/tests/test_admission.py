from concurrent.futures import ThreadPoolExecutor
import pytest

from app.admission import AdmissionUnavailable, TokenBucket


def test_refill_tenant_isolation_and_retry_after():
    clock = [0.0]
    limiter = TokenBucket(2, 0.5, clock=lambda: clock[0])
    assert limiter.admit("blue") is None
    assert limiter.admit("blue") is None
    assert limiter.admit("blue") == 2
    assert limiter.admit("green") is None
    clock[0] = 2.0
    assert limiter.admit("blue") is None
    assert limiter.admit("blue") == 2


def test_concurrent_starts_cannot_overspend():
    limiter = TokenBucket(3, clock=lambda: 0.0)
    with ThreadPoolExecutor(max_workers=8) as pool:
        results = list(pool.map(limiter.admit, ["blue"] * 20))
    assert results.count(None) == 3


def test_capacity_does_not_evict_active_quota():
    clock = [0.0]
    limiter = TokenBucket(1, 1, max_keys=1, clock=lambda: clock[0])
    limiter.admit("blue")
    with pytest.raises(AdmissionUnavailable):
        limiter.admit("green")
    assert limiter.admit("blue") == 1
    clock[0] = 1.0
    assert limiter.admit("green") is None


@pytest.mark.parametrize("rate", [0, -1, float("nan"), float("inf"), True])
def test_bad_configuration_rejected(rate):
    with pytest.raises(ValueError):
        TokenBucket(refill_per_second=rate)


def test_http_uses_authenticated_tenant_and_keeps_retry_header(client, monkeypatch):
    import app.admission as admission
    monkeypatch.setenv("REQUEST_RATE_LIMIT_ENABLED", "true")
    monkeypatch.setattr(admission, "request_limiter", TokenBucket(1, clock=lambda: 0.0))
    assert client.get("/api/models").status_code == 200
    rejected = client.get("/api/models", headers={"X-Tenant": "invented"})
    assert rejected.status_code == 429
    assert rejected.headers["Retry-After"] == "1"
    assert rejected.json()["reason_code"] == "RATE_LIMITED"
    assert client.get("/api/models", headers={"Authorization": "Bearer second-reader"}).status_code == 429
    assert client.get("/api/models", headers={"Authorization": "Bearer other-reader"}).status_code == 200
    assert client.get("/api/models", headers={"Authorization": "Bearer invalid"}).status_code == 401
    assert client.get("/health").status_code == 200
