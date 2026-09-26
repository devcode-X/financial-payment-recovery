# Vasuli — Multi-Page Product Site Map & Information Architecture

**Status:** Proposed / Awaiting Approval  
**Document Version:** 1.0  
**Target:** Restructure from a single dashboard tab-switcher into an authentic, multi-page enterprise recovery operations product.

---

## 1. Executive Summary & Design Rationale

Vasuli currently serves its functionality (`/batch`, `/exceptions`, `/cases/:caseId`, `/demo`) inside a single dashboard envelope where page changes feel like switching secondary tabs within a single view. 

To transform Vasuli into an authentic enterprise product that immediately commands credibility from judges and operators:
1. **Public Front Door (`/`)**: A dedicated landing page that introduces the problem, displays the 5-stage architecture, exposes an un-fudged "proof strip" of computed pipeline results, and provides clear calls-to-action into the live product and GitHub.
2. **Elevated Dedicated Product Views**: Every product route (`/batch`, `/exceptions`, `/demo`, `/cases/:caseId`) gains its own page identity, distinct page header, focused contextual metrics, and clear purpose.
3. **Productized Methodology (`/methodology`)**: Surfacing the data generation rigor, the strict Train/Holdout partition discipline, and the 4 engineering post-mortems *inside the product itself*, ensuring judges who only browse the web UI still absorb the engineering depth.
4. **Structural Separation**: Distinct navigation layouts for the public front door (minimalist, conversion-oriented) versus the internal Control Room (persistent enterprise app navigation with active states, breadcrumbs, and live environment status).

---

## 2. Navigation Architecture Decision: Persistent Top Nav vs. Sidebar

### Option A: Left Sidebar Navigation
* **Pros:** Standard for SaaS admin templates; easy to pack many vertical links.
* **Cons:** Permanently consumes **240px–280px of horizontal width**. In Vasuli, tables (`LedgerTable` has 10 columns: ID, Customer, Plan, Amount, Code, Retries, Risk Score, Proposed Action, Governed Action, Status; `ExceptionTable` has multi-column comparison & reasoning cards) require maximum horizontal viewport space. A persistent sidebar cramps table columns, forces horizontal scrollbars, and narrows chart widths.

### Option B: Persistent Elevated Top Navigation Bar (Recommended)
* **Pros:**
  1. **Maximizes Data Density:** Preserves 100% of viewport width for wide financial ledgers, taxonomy distribution charts, and multi-column stage cards.
  2. **Clear Hierarchical Separation:** Enables a clean distinction between the **Public Landing Navigation** (minimalist: Brand, Methodology, GitHub, "Enter Control Room →") and the **Control Room Navigation** (Global App Bar + Route Navigation + Partition Context + Export Action).
  3. **Visual Alignment with Light FinTech Design:** Modern financial products (Stripe Dashboard, Razorpay X, Linear, Mercury) utilize a slim, polished top header with crisp border rules, breadcrumbs, and clean route tabs rather than heavy dark sidebars.
  4. **Natural Breadcrumb Integration:** Allows `/cases/:caseId` to render a clean, high-visibility breadcrumb (`Control Room > Batch Overview > Case #REC-0248`) directly in the header zone.

### Decision: Elevated Persistent Top Navigation
We propose a **two-tier top navigation system**:
* **On Landing (`/`):** Clean, transparent-to-solid frosted header:
  `[ Vasuli Logo + Wordmark ] ---------------- [ Methodology | GitHub Repo | Demo Video | "Enter Control Room →" (Button) ]`
* **On Control Room Pages (`/batch`, `/exceptions`, `/demo`, `/methodology`, `/cases/:id`):** Persistent enterprise application header:
  - **Tier 1 (Brand & Global Utilities):** `[ Vasuli Recovery Operations ] --- [ "Razorpay Test Mode" live indicator | Export Manifest | Link to Home ]`
  - **Tier 2 (Primary Navigation & Context):**
    - `[ 📊 Batch Overview ]`
    - `[ 🛡️ Exception Audit (Badge: 35) ]` (Dynamically bound to metrics.exceptionCount)
    - `[ ⚡ Live Test Demo ]`
    - `[ 📖 Methodology & Post-Mortems ]`
    - *Right aligned on data pages:* `[ Partition Selector: Holdout (100) | Train (250) | All (350) ]`

---

## 3. Comprehensive Site Map

```
Vasuli Product Architecture
│
├── "/" — Public Landing Page (NEW)
│   ├── Hero Section (Problem statement, value proposition, primary CTA)
│   ├── Proof Strip (Live-computed metrics: holdout precision, recovery rate, compliance)
│   ├── 5-Stage Pipeline Architecture (Interactive visual overview)
│   ├── The Governance Difference (Brute-force vs. Policy-governed comparison)
│   ├── Engineering Rigor Preview (Holdout discipline & post-mortem teaser)
│   └── Footer & Access Points (GitHub, Video Demo, Launch Dashboard)
│
├── "/batch" — Batch Recovery Overview (Control Room Core)
│   ├── Page Header: "Batch Recovery Overview" + Real-time recovery velocity
│   ├── Partition Selector Bar (Holdout N=100 / Train N=250 / Full N=350)
│   ├── Multi-Stage Model Performance Panel (Audited holdout metrics)
│   ├── Hero Recovery Metrics (Total At-Risk, Recovered, In-Progress, Halted)
│   ├── Interactive Decline Taxonomy Distribution & Filter Bar
│   └── Live Case Ledger (Interactive, filterable, click-through to case detail)
│
├── "/exceptions" — Exception Audit Report (Elevated First-Class Screen)
│   ├── Dedicated Header: "Exception Audit Report"
│   │   └── Subtitle: "Every case where our agent disagreed with ground truth — surfaced, not hidden."
│   ├── Partition Context & Audit Scope Summary (Discrepancy count, false positive cost)
│   ├── Exception Category Filters (False Positives, False Negatives, Disagreements)
│   ├── Honest Exception Highlights (Largest value at risk, most common error code)
│   └── Exception Forensic Table (Ground truth vs. Agent prediction + Gemini LLM rationale)
│
├── "/cases/:caseId" — Case Forensic Detail (Investigative Drill-Down)
│   ├── Top Breadcrumb Nav: "← Back to Batch Overview / Exception Audit"
│   ├── Case Identity & Financial Summary Header
│   ├── 4 Core Investigative Questions:
│   │   1. What happened? (Transaction failure timeline, decline code analysis)
│   │   2. What did the agent decide? (Risk score, predicted action, rationale)
│   │   3. What did the governance gate do? (Policy checks, retry limits, overrides)
│   │   4. What is the current ground-truth outcome? (Replay state, P2P status)
│   └── Raw JSON Data Inspector (Full payload auditability)
│
├── "/demo" — Live Test-Mode Demonstration (Interactive API Console)
│   ├── Page Header: "Razorpay Test-Mode Gateway & Live Replay"
│   ├── Scenario Selector (Card Blocked, Insufficient Funds, Revoked Mandate, Gemini Ambiguous)
│   ├── Real-Time API Dispatcher (Interactive step-by-step pipeline execution)
│   ├── Live Gateway Request/Response Visualizer (Actual Razorpay API payloads)
│   └── Terminal Execution Log (ANSI-styled step-by-step pipeline trace)
│
├── "/methodology" — Engineering Methodology & Post-Mortems (NEW)
│   ├── Page Header: "System Architecture & Engineering Methodology"
│   ├── Synthetic Data Generation & Realistic Indian Payment Stack Dynamics
│   ├── Partition Discipline: Strict Train (250) vs. Holdout (100) Isolation
│   ├── 4 Critical Engineering Post-Mortems ("What Broke and How We Fixed It"):
│   │   1. Value-Attribution Discrepancy & Metric Drift Fix
│   │   2. Silent Gemini Mock Fallback Discovery & Live Network Wiring
│   │   3. Intermediate Cache Value-Summing Desynchronization Fix
│   │   4. Train Partition In-Sample Leakage Elimination
│   └── The "Honest Metrics" Philosophy (Why we report 64.4% precision and 33.3% LLM accuracy)
│
└── "*" — Not Found (404 Screen)
    └── Clean recovery screen redirecting back to "/" or "/batch"
```

---

## 4. Detailed Page Specifications & Wireframes

### Page 1: "/" — Landing Page (NEW)

#### Purpose
The public front door for judges, engineers, and financial operators. Communicates the mission, demonstrates mathematical and architectural credibility before entering the operational dashboard, and pulls live computed figures directly from the data layer.

#### Layout & Wireframe Breakdown
```
+-----------------------------------------------------------------------------------+
| [V] Vasuli       Methodology    GitHub Repo    Demo Video    [ Enter Control Room ]|
+-----------------------------------------------------------------------------------+
|                                                                                   |
|  [ BADGE: POLICY-GOVERNED SUBSCRIPTION RECOVERY ]                                  |
|                                                                                   |
|  Autonomous Payment Recovery for Indian Subscription Stacks                       |
|                                                                                   |
|  Stop burning customer trust with blind retries. Vasuli blends machine learning   |
|  recoverability scoring, Gemini LLM root-cause diagnosis for ambiguous bank       |
|  declines, and strict governance safety gates that halt retries before issuer     |
|  fraud penalties hit.                                                             |
|                                                                                   |
|  [ Launch Live Dashboard -> ]     [ Explore Methodology ]     [ Watch Video (3m) ]|
|                                                                                   |
+-----------------------------------------------------------------------------------+
|  THE PROOF STRIP (Dynamic metrics evaluated across 350 real simulated cases)      |
|                                                                                   |
|  ₹1,98,868.00        64.44%             0 Violations         100% Accounted      |
|  Total Value         Holdout Precision  Across 3 Governance  350/350 Replay Cases |
|  Recovered           (Unseen N=100)     Safety Ceilings      Audited             |
+-----------------------------------------------------------------------------------+
|                                                                                   |
|  THE 5-STAGE PIPELINE ARCHITECTURE                                               |
|  [ Interactive Flowchart / Stage Cards with Visual Connectors ]                   |
|                                                                                   |
|  Stage 1: Risk Detector -> Stage 2: Diagnoser -> Stage 3: Governance Gate         |
|  (Gradient Boosting)       (Rule Engine + LLM)    (Hard Stops & Retry Limits)     |
|                                                                   |               |
|                               Stage 4: Execution Gateway <--------+               |
|                               (Razorpay Test Mode API)                            |
|                                           |                                       |
|                               Stage 5: Promise-to-Pay Tracker                     |
|                               (Grace Periods & Auto Write-Off)                    |
|                                                                                   |
+-----------------------------------------------------------------------------------+
|                                                                                   |
|  WHY GOVERNANCE MATTERS: THE 3 CRITICAL SAFETY GATES                              |
|                                                                                   |
|  [ Hard Stop: Closed Accounts ]  [ Retry Ceilings (<=3) ]  [ Low Confidence Guard]|
|  73 cases stopped immediately.   16 runaway retry loops   9 cases with <15% prob  |
|  Prevents negative issuer        halted. Escalated to     routed to human review  |
|  scoring and wasted fees.        human review queue.      instead of blind debit. |
|                                                                                   |
+-----------------------------------------------------------------------------------+
|                                                                                   |
|  HONEST ENGINEERING CALLOUT                                                       |
|  "No fabricated 99% accuracy claims. We publish our genuine 64.4% holdout         |
|   precision, 16 false positives, and 33.3% LLM ambiguous decline agreement."      |
|   [ Read Our Post-Mortems & Methodology -> ]                                      |
|                                                                                   |
+-----------------------------------------------------------------------------------+
|  FOOTER: Vasuli Recovery Operations | Razorpay Hackathon 2026 | [GitHub] [Docs]   |
+-----------------------------------------------------------------------------------+
```

#### Data Integrity Guarantee
* **Zero hardcoded numbers:** The proof strip imports directly from `pipeline_outcome_summary.json`, `holdout_evaluation.json`, and `governance_evaluation.json` via the existing `types/recovery.ts` and `utils/metrics.ts`.
* Total recovered value dynamically shows `pipeData.total_cases_350.values_inr.recovered_value_inr` (₹1,98,868.00).
* Holdout precision dynamically shows `evalData.precision` (64.44%).
* Policy violations dynamically show `govData.policy_violations` (0).

---

### Page 2: "/batch" — Batch Recovery Overview (EXISTING — Reframed)

#### Purpose
The primary operational cockpit. Reframed from an internal tab into a standalone command center page with full context, partition controls, and drill-down capabilities.

#### Structural Updates
1. **Page Header:** Adds an explicit, authoritative page title:
   - Title: `Batch Recovery Overview`
   - Subtitle: `Autonomous triage ledger and policy-governed intervention manifest across active recurring subscriptions.`
2. **Dedicated Control Bar:** Retains the partition switch (`Holdout N=100`, `Train N=250`, `All N=350`) with visual active badges.
3. **Multi-Stage Performance Panel:** Retains its full verified 4-card audit status, displayed prominently when evaluating the `Holdout` partition.
4. **Hero Metrics & Taxonomy Bar:** Direct interactive filters and drill-down into the comprehensive 10-column `LedgerTable`.

---

### Page 3: "/exceptions" — Exception Audit Report (EXISTING — Elevated)

#### Purpose
Elevated to a first-class audit screen. This is where Vasuli proves its engineering integrity to judges by highlighting every disagreement, false positive, and false negative.

#### Structural Updates
1. **Prominent Dedicated Page Header:**
   - Title: `Exception Audit & Discrepancy Forensic Report`
   - Subtitle: `"Every case where our agent disagreed with ground truth — surfaced, not hidden."`
   - Audit Status Badge: `{exceptionCount} Audit Discrepancies on Holdout (35 Verified) | Zero Hidden Failures`
2. **Contextual Narrative Banner:**
   - Explains the two classes of exceptions: **Diagnostic Discrepancies** (where model predictions diverged from historical outcomes) and **Intentional Governance Overrides** (where the policy engine deliberately intervened to prevent unsafe action).
3. **Strict No-Action Constraint:**
   - Absolutely **no approve/reject or triage buttons**. The screen remains strictly an immutable audit manifest for compliance officers and risk auditors.

---

### Page 4: "/cases/:caseId" — Case Detail (EXISTING — Preserved)

#### Purpose
Deep forensic investigation of an individual recovery record.
* Preserves the 4-question investigative structure:
  1. *What happened?* (Decline reason, amount, card/mandate details)
  2. *What did the agent decide?* (Predicted action, confidence, LLM diagnosis)
  3. *What did governance do?* (Policy rules, retry limit check, override rationale)
  4. *What was the outcome?* (P2P status, recovery timeline)
* Enhanced navigation: Clear breadcrumb link `← Back to Batch Overview` or `← Back to Exception Audit` depending on referral source.

---

### Page 5: "/demo" — Live Test-Mode Demo (EXISTING — Preserved)

#### Purpose
Live interactive test environment connecting simulated failure scenarios with the Razorpay Test Mode execution gateway.
* Scenario picker (Insufficient Funds, Card Blocked, Revoked Mandate, Ambiguous Decline).
* Step-by-step pipeline visualizer showing real-time state transition from webhook to resolution.

---

### Page 6: "/methodology" — Engineering Methodology & Post-Mortems (NEW)

#### Purpose
Brings the deep technical credibility from the README directly into the web application. Judges often judge live sites without opening the GitHub README; this page ensures they experience our engineering rigor, partition discipline, and post-mortems first-hand.

#### Page Content & Structure
1. **Section 1: Data Architecture & Realistic Indian Payment Simulation**
   - Explanation of the 350-case dataset modeled after Indian recurring billing dynamics (UPI Autopay, e-NACH, Rupay/Visa/Mastercard mandates).
   - Real-world distribution of decline codes (insufficient funds, mandate revoked, issuer down, generic decline).
2. **Section 2: Train/Holdout Partition Discipline**
   - Why 250 cases were isolated for model training and 100 strictly withheld as unseen test cases.
   - Zero-leakage policy: Why governance low-confidence guards and ML metrics are reported exclusively on the Holdout set.
3. **Section 3: Engineering Post-Mortems ("What Broke & How We Fixed It")**
   - Interactive accordion or card grid of the 4 real technical bugs solved:
     - *Post-Mortem 1:* Value-Attribution Discrepancy & Metric Drift Fix
     - *Post-Mortem 2:* The Silent Gemini Mock Fallback & Live Socket Wiring
     - *Post-Mortem 3:* Intermediate Cache Value-Summing Desynchronization
     - *Post-Mortem 4:* Train Partition In-Sample Leakage Elimination
4. **Section 4: The Honest Metrics Manifesto**
   - Detailed justification of why 64.44% precision is a realistic, deployable machine learning result for payment recovery, contrasting with impossible 99% hackathon claims.

---

## 5. Summary of What Changes vs. What Stays Untouched

| Element | Status | Notes |
| :--- | :--- | :--- |
| **Route `/`** | **NEW** | Standalone Landing Page with Hero, Proof Strip, Architecture, CTAs |
| **Route `/methodology`** | **NEW** | Full-screen technical post-mortems and partition methodology |
| **Top Navigation** | **NEW** | Dual-tier header (public on `/`, enterprise app nav on `/batch`, `/exceptions`, etc.) |
| **Page Transitions** | **IMPROVED** | Smooth route fade + instant scroll-to-top on every path change |
| **Route `/batch`** | **UNCHANGED** | Same layout, charts, ledger, and partition filtering functionality |
| **Route `/exceptions`** | **UNCHANGED** | Same audit table, same 35 computed holdout cases, same no-action compliance rule |
| **Route `/cases/:caseId`** | **UNCHANGED** | Same 4-question investigative layout and JSON inspector |
| **Route `/demo`** | **UNCHANGED** | Same live test-mode replay and scenario simulations |
| **Computed Metrics** | **100% LOCKED** | All values pull from existing verified JSON artifacts |

---

## 6. Next Steps & Approval Gate

Once approved, implementation will proceed in the following order:
1. Create `/` Landing Page component (`src/components/LandingPage.tsx`) using existing verified JSON data for the proof strip.
2. Create `/methodology` component (`src/components/MethodologyView.tsx`) surfacing the architecture and post-mortems.
3. Refactor `Header.tsx` to distinguish between the Landing view and Control Room views with active navigation styling.
4. Update `App.tsx` routing:
   - `/` renders `LandingPage`
   - `/batch` renders `BatchOverviewScreen`
   - `/exceptions` renders `ExceptionsScreen`
   - `/demo` renders `LiveDemoScreen`
   - `/methodology` renders `MethodologyView`
   - `/cases/:caseId` renders `CaseDetailRoute`
5. Verify all routes, responsive views, transitions, and zero-metric-drift guarantees.
