"""Regression fixtures for the frozen JSON ensemble. Run with pytest, FastAPI and httpx."""
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from vasuli_api import router

app = FastAPI()
app.include_router(router)
client = TestClient(app)
KEYS = "reason status amount tenure successes failures retries days".split()
CASE = dict(zip(KEYS, ("ISSUER_DOWN", "active", 499, 12, 10, 1, 0, 30)))
BLOCK, REVIEW, OK = "Blocked by simulation rules", "Review required in simulation", "No simulation block"


@pytest.mark.parametrize("change,score,policy", [
    ({}, 0.8105717400, OK),
    (dict(status="closed"), 0.0538676290, BLOCK),
    (dict(reason="MANDATE_REVOKED"), 0.3910926634, BLOCK),
    (dict(reason="FRAUD_SUSPECTED"), 0.2300681266, BLOCK),
    (dict(reason="CARD_BLOCKED", status="dormant"), 0.0292049179, BLOCK),
    (dict(zip(KEYS, ("INSUFFICIENT_FUNDS", "dormant", 2999, 24, 20, 2, 1, 15))), 0.1765949051, REVIEW),
    (dict(zip(KEYS, ("CARD_EXPIRED", "active", 999, 6, 5, 1, 3, 40))), 0.5984108129, REVIEW)])
def test_fixed(change, score, policy):
    body = client.post("/api/vasuli", json=CASE | change).json()
    assert body == dict(model="Gradient boosting", trees=150, score=pytest.approx(score, abs=1e-9),
                        policy=policy, execution=False, synthetic=True)


@pytest.mark.parametrize("bad", [
    dict(reason="NOPE"), dict(status="CLOSED"), dict(extra=1), dict(amount=0), dict(amount=100001),
    dict(amount=499.0), dict(tenure=241), dict(retries=11), dict(days=-1), dict(failures="1"),
    dict(successes=True), dict(days=None)])
def test_invalid(bad):
    assert client.post("/api/vasuli", json=CASE | bad).status_code == 422
