# Data Dictionary — Vasuli Synthetic Payment Recovery Dataset

## Files

| File | Rows | Purpose |
|---|---|---|
| `train_batch.csv` | 250 | Full visible + ground-truth columns. Use freely to build, tune, and validate your risk detector, diagnoser, and intervention agent. |
| `holdout_batch_visible.csv` | 100 | **Only visible columns.** This is what your agent should run on for the final evaluation. Treat it as unseen production data. |
| `holdout_batch_ground_truth.csv` | 100 | Hidden outcomes for the holdout batch, keyed by `record_id`. Only join this in **after** your agent has produced its decisions — this is what you score against for your reported metrics. |

Random seeds differ between train (42) and holdout (999), so the two batches are statistically independent draws from the same generative process — the holdout isn't just a slice of the training data.

## Visible columns (what your agent sees)

| Column | Type | Description |
|---|---|---|
| `record_id` | string | Unique ID per failed-payment event |
| `customer_id` | string | Synthetic customer identifier |
| `failure_timestamp` | ISO datetime | When the payment attempt failed |
| `decline_reason_code` | categorical | One of 10 decline codes (see below) — this is your root-cause diagnosis input |
| `subscription_amount_inr` | float | The recurring charge amount at risk |
| `tenure_months` | int | How long the customer has been subscribed |
| `past_successful_payments` | int | Historical successful charges for this customer |
| `past_failed_payments` | int | Historical failed charges for this customer |
| `retry_count_so_far` | int | How many times THIS specific failure has already been retried |
| `days_since_last_success` | int | Days since the customer's last successful payment |
| `account_status` | categorical | `active`, `dormant`, or `closed` |

## Decline reason codes and category

| Code | Category | Notes |
|---|---|---|
| `INSUFFICIENT_FUNDS` | funds | Often recoverable with a scheduled retry (e.g. after salary date) |
| `LIMIT_EXCEEDED` | funds | Similar to insufficient funds |
| `CARD_EXPIRED` | instrument | Needs the customer to update their payment method |
| `INVALID_CVV` | instrument | Needs the customer to re-enter/update details |
| `CARD_BLOCKED` | instrument | Usually not recoverable via retry |
| `MANDATE_REVOKED` | mandate | NACH/UPI Autopay mandate needs re-authorization |
| `ISSUER_DOWN` | technical | Transient — immediate retry often works |
| `NETWORK_TIMEOUT` | technical | Transient — immediate retry often works |
| `FRAUD_SUSPECTED` | risk | Should be escalated to human review, not auto-retried |
| `BANK_DECLINED_GENERIC` | unknown | Ambiguous — genuinely needs diagnosis, not a lookup table |

## Hidden ground-truth columns (evaluate against these — do not train on them)

| Column | Type | Description |
|---|---|---|
| `true_is_recoverable` | bool | Whether this payment was, in fact, recoverable — a **stochastic** outcome (drawn from a probability, not a hard threshold), so it isn't perfectly predictable from the visible features. That's intentional: a real system won't be perfect either, and your reported precision/recall should reflect that honestly. |
| `true_best_action` | categorical | The action category a well-reasoned agent should have picked: `retry_now`, `retry_scheduled`, `nudge_update_method`, `nudge_remandate`, `escalate_human_review`, `write_off` |
| `true_recovery_probability` | float | The underlying probability used to draw the stochastic outcome — useful for calibration analysis if you want to go deeper than a binary accuracy number |
| `true_recovered_amount_inr` | float | Amount recovered if `true_is_recoverable` is True, else 0 |
| `true_days_to_recovery` | float/null | How long recovery took, for time-to-recovery metrics |

## How ground truth was generated (for your own transparency / video narration)

Recoverability probability starts from a base rate per decline-reason category, then is adjusted by: customer tenure and payment history (loyal customers recover better), how many retries have already failed on this specific case (each failed retry lowers the odds), account status (dormant/closed accounts are much harder or impossible to recover), and staleness (failures sitting unresolved for 45+ days recover less often). Closed accounts are always forced to `write_off`. The final outcome is a random draw against that probability — not a deterministic rule — so your agent is genuinely being tested on a noisy, realistic problem rather than reverse-engineering a lookup table.

## Suggested evaluation approach

1. Run your full pipeline (risk detector → diagnoser → intervention agent) on `holdout_batch_visible.csv` only.
2. Record your agent's decision per record: predicted recoverable (y/n), chosen action, and (if executed) simulated outcome.
3. Join in `holdout_batch_ground_truth.csv` by `record_id`.
4. Report: recovery-detection precision/recall, intervention-selection accuracy (predicted action vs `true_best_action`), total recovered value vs total recoverable value in the batch, and your exception list (cases where you were wrong, with a one-line reason why).
