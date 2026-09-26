# Vasuli System Architecture & 5-Stage Pipeline Specification

Vasuli is an autonomous, policy-governed payment recovery operations engine built for Indian subscription and recurring payment failures on Razorpay, UPI Autopay, and e-NACH mandates.

---

## 1. End-to-End Pipeline Architecture

```mermaid
flowchart TD
    A[Inbound Failure Webhook: subscription.charged.failed] --> B[Stage 1: Risk Detector]
    B -->|Predicted Recoverability & Probability| C[Stage 2: Root-Cause Diagnoser]
    C -->|Intervention Strategy Recommendation| D[Stage 3: Intervention Selector - Governance Gate]
    
    subgraph Governance Bounds
        D1{Account Closed?} -->|Yes| D2[Hard Stop: write_off]
        D3{Retry Count >= 3?} -->|Yes| D4[Ceiling: escalate_human_review]
        D5{Probability < 15% on Auto?} -->|Yes| D6[Guard: escalate_human_review]
        D7{Policy Cleared?} -->|Yes| D8[Pass-Through: Bounded Action]
    end
    
    D --> D1 & D3 & D5 & D7
    D2 & D4 & D6 & D8 --> E[Stage 4: Execution Gateway & Replay]
    
    E -->|Scheduled Retry / Customer Nudge| F[Stage 5: Promise-to-Pay State Tracker]
    F -->|Paid before Deadline| F1[State: Promise Kept - Recovered]
    F -->|Grace Period Passed without Payment| F2[State: Promise Broken - Auto-transition to write_off]
```

---

## 2. Stage-by-Stage Functional Definitions

| Pipeline Stage | Module | Input Signals | Decision / Logic | Bounded Output |
| :--- | :--- | :--- | :--- | :--- |
| **Stage 1: Risk Detector** | `risk_detector/train_risk_detector.py` | Decline code, past payment history, tenure, retry count, days since success | Gradient Boosting Classifier | `predicted_is_recoverable` (bool), `predicted_recovery_probability` (float) |
| **Stage 2: Root-Cause Diagnoser** | `diagnoser/diagnose_root_cause.py` | Decline reason code + visible account signals | Deterministic Rule Engine for 9 unambiguous codes + Live Gemini 3.5 Flash Lite LLM for `BANK_DECLINED_GENERIC` | `predicted_action` (one of 6 actions), `rationale` (string) |
| **Stage 3: Intervention Selector (Governance Gate)** | `agent/select_interventions.py` | Stage 1 probability + Stage 2 action + account status + retry count | Priority Policy Bounds: 1) Hard Stop on Closed, 2) Retry Ceiling ($\ge 3$), 3) Low Confidence Guard ($<15\%$) | `final_action` (strictly bounded), `override_rule_fired`, `cooldown_window` |
| **Stage 4: Execution Gateway** | `execution/track_execution_outcomes.py` & `execution/execution_demo/` | Final action + gateway channel | Real Razorpay Test API client (`POST /v1/payment_links`, `POST /v1/subscriptions/{id}/retry`) + historical replay | `pipeline_outcome` (recovered, correctly stopped, attempted not recovered, missed recovery) |
| **Stage 5: Promise-to-Pay Tracker** | `execution/track_execution_outcomes.py` | Nudge / scheduled action + recovery timeline | State machine with 3d/5d grace windows | `p2p_promise_state` (promise kept / broken), stopping rule enforcement |

---

## 3. Methodological Partition Discipline

* **Train Partition (250 Records)**:
  * Reference mode: Model training was conducted on this dataset. To avoid in-sample leakage, model predictions for Stages 1 & 2 are not evaluated on train.
  * Visible policy bounds (`hard_stop_closed` and `retry_ceiling` for $\ge 3$ attempts) are applied directly to establish true pipeline governance metrics.
* **Holdout Partition (100 Records)**:
  * Unseen evaluation benchmark: Evaluated strictly once with live Stage 1 ML inference, Stage 2 Diagnoser (including live Gemini API calls), and full Stage 3 Governance overrides.
