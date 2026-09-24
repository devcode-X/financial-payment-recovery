"""
Vasuli — Synthetic Payment Recovery Dataset Generator
=======================================================

Generates realistic recurring-payment failure records for the
"Payment Failure -> Root Cause -> Recovery" agent (Track 3: AI Revenue
Recovery, Razorpay Buildathon).

Design principles:
- Two INDEPENDENT batches are generated with different random seeds:
    1. train_batch.csv     -> use this to build/tune your risk detector,
                               diagnoser, and intervention agent.
    2. holdout_batch.csv   -> FREEZE THIS. Do not look at ground-truth
                               columns until your full pipeline is built.
                               Run your agent on the visible columns only,
                               then score against ground truth ONCE.
- Every record has a set of VISIBLE features (what your agent sees) and
  HIDDEN ground-truth columns (what only the evaluator/you should use to
  score results). This separation is what stops the project from being
  a "made up" story -- the recoverability was decided before your agent
  ever ran, using a fixed generative process, not adjusted afterward.

Run:
    python generate_data.py
Outputs (in ./output/):
    train_batch.csv          (visible + hidden columns, for your own dev use)
    holdout_batch_visible.csv    (VISIBLE COLUMNS ONLY -- feed this to your agent)
    holdout_batch_ground_truth.csv (hidden columns, keyed by record_id -- score with this AFTER)
    data_dictionary.md
"""

import numpy as np
import pandas as pd
import uuid
import os
from datetime import datetime, timedelta

OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "output")
os.makedirs(OUTPUT_DIR, exist_ok=True)

# ---------------------------------------------------------------------------
# Decline reason taxonomy (loosely modeled on real card/UPI/NACH decline
# codes you'd see in Razorpay-style payment failure webhooks)
# ---------------------------------------------------------------------------
DECLINE_REASONS = {
    "INSUFFICIENT_FUNDS":      {"category": "funds",     "base_recover_prob": 0.55},
    "CARD_EXPIRED":            {"category": "instrument","base_recover_prob": 0.65},
    "INVALID_CVV":             {"category": "instrument","base_recover_prob": 0.70},
    "CARD_BLOCKED":            {"category": "instrument","base_recover_prob": 0.15},
    "MANDATE_REVOKED":         {"category": "mandate",   "base_recover_prob": 0.35},
    "ISSUER_DOWN":             {"category": "technical", "base_recover_prob": 0.85},
    "NETWORK_TIMEOUT":         {"category": "technical", "base_recover_prob": 0.90},
    "LIMIT_EXCEEDED":          {"category": "funds",     "base_recover_prob": 0.60},
    "FRAUD_SUSPECTED":         {"category": "risk",      "base_recover_prob": 0.03},
    "BANK_DECLINED_GENERIC":   {"category": "unknown",   "base_recover_prob": 0.30},
}

ACCOUNT_STATUSES = ["active", "active", "active", "dormant", "closed"]

# Ground-truth "correct" intervention per category -- this is what a
# well-reasoned agent SHOULD pick, used later to score the agent's
# intervention-selection accuracy (not just recovery outcome).
CATEGORY_TO_BEST_ACTION = {
    "technical": "retry_now",
    "funds":     "retry_scheduled",      # retry a few days later (e.g. after salary date)
    "instrument":"nudge_update_method",  # ask customer to update card
    "mandate":   "nudge_remandate",      # ask customer to re-authorize mandate
    "risk":      "escalate_human_review",
    "unknown":   "escalate_human_review",
}


def _draw_customer(rng):
    tenure_months = int(rng.exponential(scale=14) + 1)
    tenure_months = min(tenure_months, 60)
    past_successful_payments = max(0, int(rng.normal(tenure_months * 0.9, tenure_months * 0.2)))
    past_failed_payments = int(rng.poisson(1.2))
    monthly_amount = float(np.round(rng.choice(
        [199, 299, 499, 999, 1499, 2999, 4999, 9999],
        p=[0.18, 0.18, 0.2, 0.16, 0.12, 0.08, 0.05, 0.03]
    ), 2))
    return tenure_months, past_successful_payments, past_failed_payments, monthly_amount


def _draw_account_status(rng, decline_reason):
    # Fraud-suspected and repeated card-blocked cases skew toward closed/dormant
    if decline_reason == "FRAUD_SUSPECTED":
        return rng.choice(["active", "closed"], p=[0.3, 0.7])
    return rng.choice(ACCOUNT_STATUSES)


def _true_recovery_probability(reason_info, tenure_months, past_successful, past_failed,
                                retry_count_so_far, account_status, days_since_last_success):
    p = reason_info["base_recover_prob"]

    # Loyal, long-tenure customers with a good payment history recover better
    if tenure_months > 12 and past_successful > 8:
        p += 0.10
    if past_failed > 3:
        p -= 0.15

    # Each prior retry on THIS failure that already didn't work lowers the odds
    p -= 0.08 * retry_count_so_far

    # Dormant/closed accounts are much harder to recover regardless of reason
    if account_status == "dormant":
        p -= 0.20
    elif account_status == "closed":
        p -= 0.45

    # Long-stale failures are less likely to resolve themselves
    if days_since_last_success > 45:
        p -= 0.10

    return float(np.clip(p, 0.01, 0.97))


def generate_batch(n_records, seed, batch_name):
    rng = np.random.default_rng(seed)
    rows = []
    base_date = datetime(2026, 8, 1)

    for i in range(n_records):
        record_id = f"{batch_name}-{i:04d}"
        reason = rng.choice(list(DECLINE_REASONS.keys()),
                             p=[0.20, 0.13, 0.08, 0.07, 0.07, 0.10, 0.10, 0.10, 0.05, 0.10])
        reason_info = DECLINE_REASONS[reason]

        tenure_months, past_successful, past_failed, amount = _draw_customer(rng)
        account_status = _draw_account_status(rng, reason)
        retry_count_so_far = int(rng.choice([0, 1, 2, 3], p=[0.5, 0.3, 0.15, 0.05]))
        days_since_last_success = int(rng.exponential(scale=20))
        failure_ts = base_date + timedelta(days=int(rng.integers(0, 20)),
                                            hours=int(rng.integers(0, 24)))

        true_prob = _true_recovery_probability(
            reason_info, tenure_months, past_successful, past_failed,
            retry_count_so_far, account_status, days_since_last_success
        )
        # Stochastic ground-truth outcome -- NOT a deterministic threshold,
        # so the "right" answer isn't just recoverable-if-prob>0.5. This is
        # what your agent is trying to predict/act on well, not perfectly.
        is_recoverable = bool(rng.random() < true_prob)
        best_action = CATEGORY_TO_BEST_ACTION[reason_info["category"]]

        # If the account is closed, nothing is recoverable no matter the reason
        if account_status == "closed":
            is_recoverable = False
            best_action = "write_off"

        recovered_amount = round(amount, 2) if is_recoverable else 0.0

        # Recovery, if it happens, isn't instant -- for the promise-to-pay /
        # time-to-recovery metric
        days_to_recovery = None
        if is_recoverable:
            if reason_info["category"] == "technical":
                days_to_recovery = int(rng.integers(0, 2))
            elif reason_info["category"] == "funds":
                days_to_recovery = int(rng.integers(1, 7))
            else:
                days_to_recovery = int(rng.integers(2, 12))

        rows.append({
            # ---- VISIBLE FEATURES (what the agent sees) ----
            "record_id": record_id,
            "customer_id": f"cust_{rng.integers(10000, 99999)}",
            "failure_timestamp": failure_ts.isoformat(),
            "decline_reason_code": reason,
            "subscription_amount_inr": amount,
            "tenure_months": tenure_months,
            "past_successful_payments": past_successful,
            "past_failed_payments": past_failed,
            "retry_count_so_far": retry_count_so_far,
            "days_since_last_success": days_since_last_success,
            "account_status": account_status,

            # ---- HIDDEN GROUND TRUTH (evaluate against this, don't train on it) ----
            "true_is_recoverable": is_recoverable,
            "true_best_action": best_action,
            "true_recovery_probability": round(true_prob, 3),
            "true_recovered_amount_inr": recovered_amount,
            "true_days_to_recovery": days_to_recovery,
        })

    return pd.DataFrame(rows)


def main():
    train_df = generate_batch(n_records=250, seed=42, batch_name="train")
    holdout_df = generate_batch(n_records=100, seed=999, batch_name="holdout")

    visible_cols = [
        "record_id", "customer_id", "failure_timestamp", "decline_reason_code",
        "subscription_amount_inr", "tenure_months", "past_successful_payments",
        "past_failed_payments", "retry_count_so_far", "days_since_last_success",
        "account_status",
    ]
    ground_truth_cols = [
        "record_id", "true_is_recoverable", "true_best_action",
        "true_recovery_probability", "true_recovered_amount_inr", "true_days_to_recovery",
    ]

    train_df.to_csv(os.path.join(OUTPUT_DIR, "train_batch.csv"), index=False)
    holdout_df[visible_cols].to_csv(os.path.join(OUTPUT_DIR, "holdout_batch_visible.csv"), index=False)
    holdout_df[ground_truth_cols].to_csv(os.path.join(OUTPUT_DIR, "holdout_batch_ground_truth.csv"), index=False)

    print(f"train_batch.csv: {len(train_df)} records")
    print(f"holdout_batch_visible.csv: {len(holdout_df)} records (ground truth withheld)")
    print(f"holdout_batch_ground_truth.csv: {len(holdout_df)} records (score with this AFTER running your agent)")
    print("\nTrain batch recoverability rate:", round(train_df["true_is_recoverable"].mean(), 3))
    print("Holdout batch recoverability rate:", round(holdout_df["true_is_recoverable"].mean(), 3))
    print("\nDecline reason distribution (train):")
    print(train_df["decline_reason_code"].value_counts())


if __name__ == "__main__":
    main()
