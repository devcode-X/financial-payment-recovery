# 💳 Vasuli — Autonomous Financial Payment Recovery Engine

[Run the live simulator](https://devcode-x.github.io/financial-payment-recovery/) · [Recorded dashboard](https://devcode-x.github.io/financial-payment-recovery/#/batch) · [API health](https://devcodex-ai.onrender.com/health)

## Hosted prediction lab

Choose **Issuer outage** and run the model, then compare **Closed account**. Each submission sends eight fictional scenario fields to `POST https://devcodex-ai.onrender.com/api/vasuli`. The last three scores stay in tab memory. The shared free instance can take a minute to start or return 429 while busy.

The endpoint uses 150 gradient boosted trees trained on 250 synthetic rows. Scores are illustrative and uncalibrated. Separate simulation rules flag closed accounts, blocked cards, suspected fraud and revoked mandates regardless of model score. There is no payment execution, external messaging or live LLM call in this endpoint. Never submit customer information.

Run `python risk_detector/export_ensemble.py` with scikit-learn 1.6.1, pandas 2.2.3, NumPy 2.2.6 and FastAPI with Pydantic 2 to refit on the training CSV and compare the portable model against scikit-learn on all 350 rows. This verifies numerical parity only. The [deployment manifest](https://github.com/devcode-X/AI-STUDY-ASSISTANT/blob/main/fetch_models.py) pins the API and JSON model by commit and checksum.

The archived replay and the hosted model are separate fits. Eight of the 100 holdout scores differ by up to four percentage points. For example, holdout-0051 changes from 49.8% to 53.8%. The recorded metrics below refer to the archived files. The remaining pipeline documentation describes the original development experiments. The control room and replay pages use recorded data.

## Run the dashboard

Use Node 22. From the repository root run `npm ci`, then `npm run dev` and open the local Vite address. Run `npm run build` to type-check and build the dashboard. Static hosts can serve `dist` directly. Hash routing keeps nested pages refreshable under a repository path.

**Replay mode.** The browser reads bundled data. It sends no payments, makes no live gateway calls and displays simulated delays. Review the bundled datasets and traces for redistribution rights and private information before public hosting. Never place payment credentials in browser code.

> **An AI-powered operations control room for recovering failed recurring subscription payments on Indian payment infrastructure (UPI Autopay, e-NACH, Razorpay)**

[![Author](https://img.shields.io/badge/Author-Devansh%20Awasthi-6D28D9?style=flat-square)](https://github.com/devcode-X)
[![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=flat-square&logo=python)](https://python.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript)](https://typescriptlang.org)
[![License](https://img.shields.io/badge/License-MIT-059669?style=flat-square)](LICENSE)

---

## 🧠 What is Vasuli?

When recurring payments fail in India, subscription businesses lose revenue and alienate customers by blindly retrying cards that have already failed. **Vasuli** automates payment recovery by:

- 🔍 **Diagnosing** why each transaction failed using ML + live LLM reasoning
- 🤖 **Selecting** the optimal recovery action (retry, nudge, escalate, or write off)
- 🛡️ **Enforcing** hard governance guardrails to prevent harmful retries on closed accounts
- 📊 **Tracking** recovery promises through a structured Promise-to-Pay ledger

Built specifically for **Indian recurring payment infrastructure** — UPI Autopay, e-NACH mandates, and debit/credit cards.

---

## 📊 Verified Pipeline Results

Every metric below is read directly from evaluation artifacts in this repository.

| Pipeline Stage | Metric | Value | Source |
|:---|:---|:---:|:---|
| **Stage 1: Risk Detector** | Precision (Holdout N=100) | **63.64%** | `risk_detector/holdout_evaluation.json` |
| | Recall | **63.64%** | TP=28, FN=16 |
| | F1-Score | **63.64%** | Harmonic mean |
| | ROC-AUC | **0.7549** | Rank discrimination |
| | 5-Fold CV F1 (Train N=250) | **0.6558 ± 0.0575** | AUC: 0.8134 ± 0.0569 |
| **Stage 2: Root-Cause Diagnoser** | Deterministic Rule Verification | **100%** | 86/86 holdout cases |
| | Generic Decline Accuracy | **33.33% Holdout** | 3/9 cases; 10/19 train |
| **Stage 3: Governance Gate** | Policy Violations | **0 Breaches** | 100% compliance |
| | Closed Account Hard Stops | **19 Holdout / 54 Train** | `agent/governance_evaluation.json` |
| **Stage 4: Pipeline Execution** | Recovered Value | **₹50,163 Holdout / ₹1,95,869 Full** | `execution/pipeline_outcome_summary.json` |
| | Recovered Cases | **37 Holdout / 131 Full** | Out of 100 / 350 |
| **Stage 5: Promise-to-Pay** | Stopping Rule Compliance | **0 Violations** | 100% compliance |

> *Pipeline execution outcomes reflect pre-generated synthetic ground truth, not a live payment network re-execution.*

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    subgraph Ingestion
        A[Inbound Webhook: subscription.charged.failed]
    end

    subgraph Stage1["Stage 1: Risk Detector"]
        A --> B[Gradient Boosting Classifier]
        B -->|predicted_is_recoverable + probability| C
    end

    subgraph Stage2["Stage 2: Root-Cause Diagnoser"]
        C{Decline Code?}
        C -->|Deterministic 8 Codes| D[Rule Engine — 100% Verified]
        C -->|BANK_DECLINED_GENERIC| E[Gemini Flash Lite — Live Reasoning]
        C -->|CARD_BLOCKED| D2[Action: escalate_human_review]
        D & E & D2 -->|predicted_action + rationale| F
    end

    subgraph Stage3["Stage 3: Governance Gate"]
        F{Account Closed or Blocked?}
        F -->|Yes| G2[HARD_STOP → write_off]
        F -->|No| G3{Retry Count ≥ 3?}
        G3 -->|Yes| G4[RETRY_CEILING → escalate_human_review]
        G3 -->|No| G5{Prob < 15%?}
        G5 -->|Yes| G6[LOW_CONFIDENCE_GUARD → escalate]
        G5 -->|No| G7[PASS-THROUGH → Bounded Action]
    end

    subgraph Stage4["Stage 4: Execution Gateway"]
        G2 & G4 & G6 & G7 --> H[Razorpay API Dispatcher]
        H -->|Customer Nudge / Scheduled Retry| I
    end

    subgraph Stage5["Stage 5: Promise-to-Pay Ledger"]
        I{Payment Received?}
        I -->|Before deadline| J[Promise Kept → Re-enable Subscription]
        I -->|Grace period expires| K[Promise Broken → Auto write_off]
    end
```

---

## 🖥️ Product Tour — 6 Operational Views

| View | Route | Purpose |
|:---|:---|:---|
| **Executive Landing** | `/` | High-level KPIs: ₹1,95,869 recovered, 0 breaches, 100% rule-verification |
| **Batch Overview** | `/batch-overview` | Command center with filters, decline breakdowns, and 350-case ledger |
| **Exception Audit** | `/exceptions` | Isolates pipeline divergence cases with trace inspection |
| **Case Detail** | `/case/:recordId` | Full Stage 1–5 audit chain with Gemini LLM trace |
| **Live Demo** | `/live-demo` | Interactive sandbox — fire test webhooks, inspect Razorpay responses |
| **Methodology** | `/methodology` | Engineering disclosure: post-mortems, metrics philosophy, partition discipline |

---

## 🐛 Engineering Post-Mortems

Production systems encounter bugs. We document four real failures found during development:

### Post-Mortem 1 — Value Attribution Discrepancy
- **Bug**: Dashboard reported recovered value differing by **₹8,000** from database aggregates
- **Root Cause**: UI blended reference-mode labels with raw ML Boolean flags
- **Fix**: Refactored into deterministic sums: `Recovered = sum(amount) where predicted_is_recoverable == True`

### Post-Mortem 2 — Silent Gemini Mock Fallback
- **Bug**: Unconfigured env var silently routed Gemini calls to a local mock; API errors routed to `retry_now` (riskier) instead of safe fallback
- **Fix**: Enforced `python-dotenv`, connected to live `models/gemini-3.5-flash-lite`, all exceptions → `escalate_human_review`

### Post-Mortem 3 — Intermediate Cache Desync
- **Bug**: Holdout recovered value reported as **₹45,955** instead of actual **₹50,163** (₹7,207 gap)
- **Fix**: Removed intermediate JSON caching; execution tracker reads directly from source CSVs via Pandas

### Post-Mortem 4 — In-Sample Leakage in Training Governance
- **Bug**: `low_confidence_guard` applied to training records (in-sample leakage)
- **Fix**: Strict train/holdout partition: `low_confidence_guard` only on unseen holdout (10 cases)

---

## 🎯 Honest Metrics Philosophy

Unlike many AI demos reporting 95%+ metrics via training-set evaluation:

- **63.64% precision** on the recorded synthetic holdout
- **33.33% accuracy** on ambiguous generic decline diagnosis — not inflated
- **0 compliance breaches** — hard governance enforced

> A calibrated 64% on an unseen holdout represents: 29 successful recoveries, 16 wasted retries, 15 missed recoveries (₹13,885 in uncaptured revenue).

### LLM Divergence Finding
In both independent live re-executions, `gemini-3.5-flash-lite` consistently inferred soft balance constraints (→ `retry_scheduled`) on healthy accounts while the benchmark designated them for `escalate_human_review`. This confirms LLMs systematically favor recovery — exactly why hard Stage 3 governance guardrails are critical.

---

## ⚙️ How to Run

### Prerequisites
- Python 3.10+
- Node.js 18+
- Gemini API key

### Step 1: Clone & Setup

```bash
git clone https://github.com/devcode-X/financial-payment-recovery.git
cd financial-payment-recovery

python -m venv venv
# Windows:
.\venv\Scripts\Activate.ps1
# macOS/Linux:
source venv/bin/activate

pip install -r requirements.txt
```

### Step 2: Configure Environment

```bash
cp .env.example .env
# Add your Gemini API key:
# GEMINI_KEY=your_actual_gemini_api_key
```

### Step 3: Run the 5-Stage Pipeline

```bash
# Optional: Retrain Stage 1 Gradient Boosting Risk Detector
python risk_detector/train_risk_detector.py

# Stage 2: Root-Cause Diagnoser (Rules + Gemini Flash Lite)
python diagnoser/diagnose_root_cause.py

# Stage 3: Governance Gate & Policy Interventions
python agent/select_interventions.py

# Stage 4 & 5: Execution Gateway + Promise-to-Pay Tracking
python execution/track_execution_outcomes.py

# Compile pipeline outputs into dashboard dataset
python scripts/process-data.py
```

### Step 4: Launch Dashboard

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## 📁 Repository Structure

```
financial-payment-recovery/
├── agent/
│   ├── governance_evaluation.json      # Stage 3 policy audit & override metrics
│   ├── intervention_decisions.csv      # Final selected action per transaction
│   └── select_interventions.py         # Stage 3 governance engine
├── data/
│   ├── data_dictionary.md              # Field-by-field dataset documentation
│   ├── generate_data.py                # Synthetic data generation script
│   ├── holdout_batch_ground_truth.csv  # Unseen test set ground-truth (N=100)
│   ├── holdout_batch_visible.csv       # Visible webhook transaction payload (N=100)
│   └── train_batch.csv                 # Training dataset with ground-truth (N=250)
├── diagnoser/
│   ├── diagnose_root_cause.py          # Stage 2 hybrid rule + LLM diagnosis
│   ├── diagnoser_evaluation.json       # Stage 2 per-code accuracy evaluation
│   └── diagnoser_predictions.csv       # Diagnoser output actions & rationales
├── docs/
│   ├── architecture_and_pipeline.md    # Pipeline design document
│   ├── design_decisions.md             # UI/UX design specifications (v3.0)
│   └── site_map.md                     # Application route map
├── execution/
│   ├── execution_demo/
│   │   ├── demo_razorpay_client.py     # Razorpay client sandbox wrapper
│   │   ├── live_demo_traces.json       # Test-mode webhook execution traces
│   │   └── README.md                   # Execution demo documentation
│   ├── pipeline_outcome_summary.json   # Stage 4 & 5 value recovery metrics
│   ├── promise_to_pay_ledger.csv       # Complete P2P transaction tracking
│   └── track_execution_outcomes.py     # Stage 4 replay & Stage 5 ledger tracker
├── risk_detector/
│   ├── holdout_evaluation.json         # Stage 1 precision, recall, AUC
│   ├── holdout_predictions.csv         # Stage 1 ML model predictions
│   ├── risk_detector.joblib            # Trained GradientBoostingClassifier
│   └── train_risk_detector.py          # Stage 1 model training & cross-validation
├── scripts/
│   └── process-data.py                 # Dashboard data compiler (CSV/JSON → JSON)
├── src/
│   ├── components/                     # React UI components
│   ├── data/                           # Compiled application datasets
│   ├── types/recovery.ts               # TypeScript domain interfaces
│   ├── utils/                          # Export & metrics utilities
│   ├── App.tsx                         # React router & state shell
│   ├── index.css                       # Design system tokens & styles
│   └── main.tsx                        # Application entry point
├── .env.example                        # Environment variable template
├── .gitignore                          # Git ignore rules
├── index.html                          # Single-page application HTML container
├── package.json                        # Node package manifest
├── README.md                           # Project documentation
├── requirements.txt                    # Python dependencies
└── vite.config.ts                      # Vite bundler configuration
```

---

## 🚀 Tech Stack

| Layer | Technology |
|:---|:---|
| **ML / AI** | Gradient Boosting Classifier (scikit-learn), Google Gemini Flash Lite |
| **Backend Pipeline** | Python 3.10, pandas, joblib, python-dotenv |
| **Frontend Dashboard** | React 19, TypeScript 5.7, Vite 6, React Router 7 |
| **Payment Integration** | Razorpay Test-Mode API (payment links, subscription retry) |
| **Data** | Synthetic 350-transaction Indian recurring payment dataset |

---

## 🔒 System Limitations & Deliberate Scope

- **No Direct Core Banking Integration**: Integrates with payment gateway webhooks, not NPCI/ISO 8583
- **Single-Currency (INR)**: Multi-currency FX conversion is out of scope
- **Synthetic Evaluation Dataset**: 350 transactions synthetically generated to model real Indian recurring failure patterns
- **Simulated Gateway Dispatch**: Stage 4 interfaces with sandbox/mock Razorpay wrappers, not live consumer accounts

---

## 👤 Author

**Devansh Awasthi**  
GitHub: [@devcode-X](https://github.com/devcode-X)

---

*Built for Indian financial infrastructure. Engineered for production-grade honesty.*

## Publishing dashboard updates

GitHub Pages serves the static build from main under docs. After running npm run build, replace only docs/assets and docs/index.html with the corresponding dist outputs. Preserve the architecture notes in docs. Check public traces for personal data before publishing.
