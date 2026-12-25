"""Read-only demonstration using a portable gradient-boosted tree ensemble."""
import json
import math
from pathlib import Path

from fastapi import APIRouter
from pydantic import BaseModel, ConfigDict, Field
from typing import Literal

router = APIRouter()
model = json.loads(Path(__file__).with_name("ensemble.json").read_text())


class Scenario(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")
    reason: Literal["BANK_DECLINED_GENERIC", "CARD_BLOCKED", "CARD_EXPIRED", "FRAUD_SUSPECTED",
                    "INSUFFICIENT_FUNDS", "INVALID_CVV", "ISSUER_DOWN", "LIMIT_EXCEEDED",
                    "MANDATE_REVOKED", "NETWORK_TIMEOUT"]
    status: Literal["active", "closed", "dormant"]
    amount: int = Field(ge=1, le=100000)
    tenure: int = Field(ge=0, le=240)
    successes: int = Field(ge=0, le=500)
    failures: int = Field(ge=0, le=500)
    retries: int = Field(ge=0, le=10)
    days: int = Field(ge=0, le=3650)


def score(case):
    x = [int(v == category) for v, choices in zip((case.reason, case.status), model["categories"])
         for category in choices]
    x.extend([case.amount, case.tenure, case.successes, case.failures, case.retries, case.days])
    value = model["base"]
    for tree in model["trees"]:
        i = 0
        while tree[i][0] >= 0:
            feature, threshold, left, right = tree[i]
            i = left if x[feature] <= threshold else right
        value += model["rate"] * tree[i][1]
    return 1 / (1 + math.exp(-value))


@router.post("/api/vasuli")
def predict(case: Scenario):
    if case.status == "closed" or case.reason in ("MANDATE_REVOKED", "FRAUD_SUSPECTED", "CARD_BLOCKED"):
        policy = "Blocked by simulation rules"
    elif case.status == "dormant" or case.retries >= 3 or case.reason in ("CARD_EXPIRED", "INVALID_CVV"):
        policy = "Review required in simulation"
    else:
        policy = "No simulation block"
    return dict(model="Gradient boosting", trees=len(model["trees"]), score=score(case),
                policy=policy, execution=False, synthetic=True)
