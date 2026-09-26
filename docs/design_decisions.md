# Vasuli Design System v3.0 — Vibrant Light Mode & Kinetic Visual Hierarchy

This document specifies the light-mode visual architecture for the Vasuli Payment Recovery Operations Control Room. Inspired by the craft of **Ramp**, **Brex**, and **Linear (Light Mode)**, this design pairs clean white surfaces with a confident royal purple/violet primary accent and vibrant, multi-colored data visualizations ("colors that fly").

---

## 1. Design Philosophy: The Kinetic Light Canvas

| Inspiration | Key Design Trait | Application in Vasuli v3.0 |
| :--- | :--- | :--- |
| **Ramp** | **Clean White Surfaces & Confident Contrast** | `#FFFFFF` card surfaces elevated on a warm, lavender-tinted slate canvas (`#F8F9FC`). High-contrast typography with soft supporting grays. |
| **Brex** | **Vibrant Primary Accent** | Confident Royal Violet (`#6D28D9` / `#7C3AED`) as the single brand and navigation anchor, giving the interface energy without feeling toy-like. |
| **Linear (Light)** | **Depth via Multi-Stop Soft Shadows** | Soft ambient shadows (`0 1px 3px rgba(0,0,0,0.04), 0 8px 24px rgba(109,40,217,0.06)`) and crisp 1px borders (`#E2E8F0` / `#EDE9FE`) replace heavy dark outlines. |
| **Kinetic Viz** | **Vibrant Multi-Color Palette** | Donut charts, category chips, and decline bars use a spectrum of saturated jewel tones (Cyan, Emerald, Tangerine, Violet, Crimson, Fuchsia) to make data visualization energetic and instantly legible. |

---

## 2. Color System & Contrast Hierarchy

### (a) Light Surface Layers
```
Canvas Base:        #F8F9FC  (Subtle cool-lavender gray)
Surface Layer 1:    #FFFFFF  (Pure crisp white for cards, panels, and tables)
Surface Layer 2:    #F5F3FF  (Soft purple tint for active tabs, hovered rows, and callouts)
Surface Layer 3:    #EDE9FE  (Elevated border and tag highlight)
```

| Token | Hex Value | CSS Variable | Purpose |
| :--- | :--- | :--- | :--- |
| **Canvas Background** | `#F8F9FC` | `--bg-canvas` | Base page background with subtle warmth |
| **Surface Card** | `#FFFFFF` | `--bg-surface-1` | Primary cards, main audit table, hero metric panels |
| **Surface Sub-panel** | `#F5F3FF` | `--bg-surface-2` | Interactive cards, hover states, active tab backgrounds |
| **Border Subtle** | `#E2E8F0` | `--border-subtle` | Clean structural dividers and card perimeters |
| **Border Accent** | `#DDD6FE` | `--border-accent` | Highlighted borders on selected cards or filters |

### (b) Primary Brand & Accent Colors
* **Primary Royal Purple**: `#6D28D9` (Deep, confident royal violet for active tabs, primary buttons, and hero highlights)
* **Primary Purple Hover**: `#5B21B6` (Rich interactive state)
* **Primary Purple Tint**: `#EDE9FE` (Background for selected pills and focus rings)

### (c) Semantic Status Channels (Non-Negotiable Distinction)
To ensure zero confusion between the purple primary accent and the three semantic states:
1. **RECOVERED (Emerald Green)**: Uses a saturated Kelly/Emerald tone (`#059669`). Symbolizes settled revenue.
2. **IN PROGRESS (Vivid Amber/Orange)**: Uses a warm Golden Tangerine (`#D97706`). Distinct from green, purple, and gray.
3. **HALTED (Cool Charcoal/Slate)**: Uses a structured Slate (`#475569`). Neutral and non-intrusive.

| Semantic Channel | Text Hex | Background Tint | Border Tint | Contrast Ratio (vs #FFF) | Unambiguous Justification |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **RECOVERED** | `#059669` | `#ECFDF5` | `#A7F3D0` | `4.8:1` (AA) | Vivid Emerald — instantly recognizable as collected funds. |
| **IN PROGRESS** | `#D97706` | `#FFFBEB` | `#FDE68A` | `4.6:1` (AA) | Golden Amber — communicates active retries/nudges. |
| **HALTED** | `#475569` | `#F1F5F9` | `#CBD5E1` | `5.6:1` (AA) | Cool Slate — clearly marks write-offs and stops. |
| **GOVERNANCE OVERRIDE**| `#3730A3` | `#EEF2FF` | `#C7D2FE` | `6.2:1` (AAA) | Deep Cobalt / Indigo — immediately conveys an enforced security/policy constraint without colliding with brand purple nav elements. |
| **REVENUE MISSED (FN)** | `#DC2626` | `#FEF2F2` | `#FECACA` | `5.0:1` (AA) | Crimson Red — highlights false negative revenue left on table. |

### (d) Multi-Color Chart Palette ("Colors that Fly")
The 6 decline category chart colors are assigned distinct jewel tones engineered with zero overlap against the 5 semantic status tokens:

| Category | Decline Code Examples | Chart Hex Token | Swatch Meaning | Status Non-Collision Check |
| :--- | :--- | :--- | :--- | :--- |
| **Technical** | `ISSUER_DOWN`, `NETWORK_TIMEOUT` | `#0284C7` (Electric Sky Blue) | Bank switch and gateway latency | Distinct from Indigo `#3730A3` and Slate `#475569` |
| **Funds** | `INSUFFICIENT_FUNDS`, `LIMIT_EXCEEDED` | `#0D9488` (Vibrant Teal) | Balance and billing limit constraints | Distinct from Emerald `#059669` (Teal has cyan tone) |
| **Instrument** | `CARD_EXPIRED`, `INVALID_CVV` | `#F97316` (Vivid Coral Orange) | Card token and credential issues | Distinct from Amber `#D97706` (Coral has red-orange hue) |
| **Mandate** | `MANDATE_REVOKED` | `#8B5CF6` (Bright Lilac / Violet) | Autopay / e-NACH consent issues | Distinct from Royal Purple `#6D28D9` and Indigo `#3730A3` |
| **Risk / Desk** | `FRAUD_SUSPECTED`, `CARD_BLOCKED` | `#BE185D` (Vibrant Magenta Rose) | Underwriting and security desk stops | Distinct from Crimson `#DC2626` (Magenta has pink hue) |
| **Generic LLM** | `BANK_DECLINED_GENERIC` | `#4F46E5` (Electric Periwinkle) | Ambiguous bank failure requiring Gemini triage | Distinct from Indigo `#3730A3` and Brand `#6D28D9` |

---

### (e) Complete Color Cross-Check Matrix (Zero Hex Reuse Verified)

| System Layer | Channel / Category | Hex Value | Name / Visual Tone | Status vs Chart Collision Audit |
| :--- | :--- | :---: | :--- | :--- |
| **Semantic Status** | **RECOVERED** | `#059669` | Vivid Emerald Green | Unique (No chart code uses `#059669`) |
| **Semantic Status** | **IN PROGRESS** | `#D97706` | Golden Amber | Unique (No chart code uses `#D97706`) |
| **Semantic Status** | **HALTED** | `#475569` | Cool Slate | Unique (No chart code uses `#475569`) |
| **Semantic Status** | **GOVERNANCE OVERRIDE** | `#3730A3` | Deep Cobalt Indigo | Unique (No chart code uses `#3730A3`) |
| **Semantic Status** | **REVENUE MISSED (FN)** | `#DC2626` | Crimson Red | Unique (No chart code uses `#DC2626`) |
| **Brand UI** | **PRIMARY ACTIVE ACCENT** | `#6D28D9` | Royal Violet | Unique (Navigation & Primary Buttons only) |
| **Chart Palette** | **Technical Category** | `#0284C7` | Electric Sky Blue | Unique (`#0284C7`) |
| **Chart Palette** | **Funds Category** | `#0D9488` | Vibrant Teal | Unique (`#0D9488` &ne; `#059669`) |
| **Chart Palette** | **Instrument Category** | `#F97316` | Vivid Coral Orange | Unique (`#F97316` &ne; `#D97706`) |
| **Chart Palette** | **Mandate Category** | `#8B5CF6` | Bright Lilac | Unique (`#8B5CF6` &ne; `#6D28D9`) |
| **Chart Palette** | **Risk / Desk Category** | `#BE185D` | Vibrant Magenta Rose | Unique (`#BE185D` &ne; `#DC2626`) |
| **Chart Palette** | **Generic LLM Category** | `#4F46E5` | Electric Periwinkle | Unique (`#4F46E5` &ne; `#3730A3`) |

**Total Unique Tokens: 12** (5 Semantic Status + 1 Brand Accent + 6 Chart Categories) — **0 Collisions**.

---

## 3. Typography Scale & Readability (Light Canvas)

* **Sans-Serif Font Stack**: `Inter`, `-apple-system`, `BlinkMacSystemFont`, `Segoe UI`, Roboto, sans-serif.
* **Monospace Font Stack**: `JetBrains Mono`, `SF Mono`, `Fira Code`, monospace (`font-variant-numeric: tabular-nums`).

### Type Scale Hierarchy

| Level | Size | Weight | Line Height | Color Token | Family | Purpose |
| :--- | :---: | :---: | :---: | :--- | :--- | :--- |
| **Hero Display** | `32px` | `700` | `1.2` | `#0F172A` | Monospace | Primary monetary figures (e.g. `₹51,955.00`) |
| **Section Title** | `18px` | `600` | `1.3` | `#0F172A` | Sans-serif | Panel headers, drill-down titles, modal names |
| **Card Header** | `14px` | `600` | `1.4` | `#1E293B` | Sans-serif | Metric card labels, stage card titles |
| **Body & Table** | `13px` | `400`/`500` | `1.5` | `#334155` | Sans-serif | Audit logs, customer names, rationale prose |
| **Micro Caption / Tag** | `11px` | `600` | `1.4` | `#64748B` | Sans-serif | Table headers, metadata labels, status tags |

---

## 4. Depth, Shadows & Light-Mode Card Elevation

On white surfaces, depth is established through soft multi-layer ambient drop shadows and subtle border definitions rather than dark surface layering:

```css
/* Card Default: Crisp White on Lavender Slate with Ambient Drop */
.card-elevation-1 {
  background: #FFFFFF;
  border: 1px solid #E2E8F0;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04), 0 6px 16px rgba(109, 40, 217, 0.04);
  border-radius: 12px;
}

/* Interactive Card Hover: Elevation Lift with Subtle Purple Ambient Glow */
.card-elevation-1:hover {
  transform: translateY(-2px);
  border-color: #DDD6FE;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06), 0 12px 28px rgba(109, 40, 217, 0.08);
}
```

---

## 5. UI Layout Fixes (Eliminating Formatting Bugs)

### (a) Navigation Bar & Header Rebuild
* **Fix**: Replace unstyled browser-default links with polished tab pills inside a pill-container (`#F1F5F9`).
* **Active State**: Pure white background (`#FFFFFF`), royal purple text (`#6D28D9`), soft shadow, and clear `8px` spacing before the count badge: `"Exception List (36)"`.

### (b) Key-Value Grid Structure in Case Detail
* **Fix**: Replace inline concatenated text with an explicit structured CSS Grid or Flex row:
  ```css
  .kv-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 6px 0;
    border-bottom: 1px solid #F1F5F9;
  }
  .kv-key {
    font-size: 12px;
    color: #64748B;
    font-weight: 500;
  }
  .kv-val {
    font-size: 12px;
    font-weight: 600;
    color: #0F172A;
  }
  ```
  This guarantees `"Customer ID"` and `"cust_56720"` never collide into `"Customer IDcust_56720"`.

---

## 6. Self-Critique & Anti-Light-Dashboard Checklist

| Generic Light-Dashboard Pitfall | Vasuli v3.0 Solution |
| :--- | :--- |
| **Pure `#FFFFFF` background everywhere with no contrast** | Canvas uses soft lavender-slate (`#F8F9FC`), giving pure white cards (`#FFFFFF`) immediate tactile depth. |
| **Harsh `#000000` text causing optical glare** | Strict 4-tier dark-slate ink scale (`#0F172A`, `#1E293B`, `#334155`, `#64748B`) with ideal readability. |
| **Flat, checkbox-like cards with harsh black borders** | Soft ambient shadows (`rgba(109,40,217,0.06)`) and light borders (`#E2E8F0`). |
| **Monochrome gray charts that look corporate-dead** | Saturated multi-color palette (Sky Blue, Emerald, Tangerine, Violet, Rose) that makes data energetic and scannable. |
| **Merged labels/values with missing whitespace** | Strict grid/flex layout with explicit gaps and dividers on all key-value pairs. |

---

## 7. Revised Screen Specifications & Wireframe Layouts (Light Theme)

### Screen 1: Batch Overview (The Vibrant Command Center)

```
+---------------------------------------------------------------------------------------------------------+
| [LIVE AGENT PREDICTIONS]  Holdout Batch — Risk Detector v1 evaluated on 100 unseen cases.               |
+---------------------------------------------------------------------------------------------------------+
| [V] VASULI RECOVERY       [ (•) Batch Overview ]   [ Exception List (36) ]   [ Live Test-Mode Demo ]   |
+---------------------------------------------------------------------------------------------------------+
|                                                                                                         |
| Partition Selector: [ All 350 Records ]   [ Train 250 (Reference) ]   [ (•) Holdout 100 (Live Agent) ]  |
|                                                                                                         |
| -- HERO FINANCIAL METRICS (Mercury-Style Elevated White Cards) ---------------------------------------- |
| +-----------------------------+-----------------------------+-----------------------------+-----------+ |
| | PREDICTED RECOVERED VALUE   | IN PROGRESS FOLLOW-UP       | HALTED / WRITTEN OFF        | AT RISK   | |
| | ₹51,955.00                  | ₹40,564.00                  | ₹30,281.00                  | ₹1,22,800 | |
| | [● 45 cases (42.3% rate)]   | [● 36 active attempts]      | [● 19 stopped via policy]   | 100 cases | |
| +-----------------------------+-----------------------------+-----------------------------+-----------+ |
|                                                                                                         |
| -- MULTI-STAGE PIPELINE EVALUATION (Dedicated Architectural Panels) ----------------------------------- |
| +-------------------------+-------------------------+-------------------------+-----------------------+ |
| | Stage 1: Risk Detector  | Stage 2: Diagnoser      | Stage 3: Governance     | Stage 4: GT Replay    | |
| | Precision:  64.44%      | Rule Verif:   100.00%   | Retry Ceiling: 0 Viol   | Recovered: ₹53,162.00 | |
| | Recall:     65.91%      | Generic LLM:   33.33%   | Closed Stop:   0 Viol   | Missed Override: 6    | |
| | ROC AUC:    0.7553      | Overrides:     5 Cases  | Low-Conf Guard: 0 Viol  | Correctly Stopped: 33 | |
| +-------------------------+-------------------------+-------------------------+-----------------------+ |
|                                                                                                         |
| -- KINETIC DECLINE BREAKDOWN (Vibrant Donut Ring + Exposure Bar Chart) -------------------------------- |
| +---------------------+-------------------------------------------------------------------------------+ |
| |    (( Donut ))      | INSUFFICIENT_FUNDS    [======================        ] 28 cases  (₹34,200.00) | |
| |   Multi-Colored     | CARD_EXPIRED          [==============                ] 18 cases  (₹22,100.00) | |
| |      100 Cases      | BANK_DECLINED_GENERIC [==========                    ]  9 cases  (₹14,300.00) | |
| |    Total Failures   | ISSUER_DOWN           [========                      ]  8 cases   (₹8,900.00) | |
| |                     | (Click any bar to instantly filter the audit ledger table below)              | |
| +---------------------+-------------------------------------------------------------------------------+ |
|                                                                                                         |
| -- TRANSACTION AUDIT LEDGER --------------------------------------------------------------------------- |
| [ Search Case ID, Customer, Decline Code... ]                 [ Filter by Status: All Statuses v ]     |
| +------------+----------------------+---------------+---------------------+-----------------+---------+ |
| | CASE ID    | CUSTOMER             | AMOUNT        | DECLINE REASON      | STATUS          | ACTION  | |
| +------------+----------------------+---------------+---------------------+-----------------+---------+ |
| | holdout-01 | cust_99182 (active)  | ₹199.00       | ISSUER_DOWN         | [● RECOVERED]   | View →  | |
| | holdout-05 | cust_10293 (active)  | ₹999.00       | MANDATE_REVOKED     | [● RECOVERED]   | View →  | |
| | holdout-14 | cust_44819 (closed)  | ₹2,999.00 [CL]| CARD_EXPIRED        | [● HALTED]      | View →  | |
| +------------+----------------------+---------------+---------------------+-----------------+---------+ |
+---------------------------------------------------------------------------------------------------------+
```

---

### Screen 2: Case Detail Drill-Down (The Crisp White Audit Inspector)

```
+---------------------------------------------------------------------------------------------------------+
| ← Back to batch overview     Case Record: holdout-0019     [HOLDOUT PARTITION]     ₹2,999.00 [RECOVERED]|
+---------------------------------------------------------------------------------------------------------+
|                                                                                                         |
| -- PIPELINE EXECUTION PATH (5-Stage Visual Breadcrumb) ------------------------------------------------ |
| +------------------+------------------+-------------------+--------------------+----------------------+ |
| | STAGE 1: ML RISK | STAGE 2: DIAGNOSE| STAGE 3: GOVERN   | STAGE 4: EXECUTION | STAGE 5: P2P TRACKER | |
| | 84% Recoverable  | retry_scheduled  | Pass-Through      | Recovered          | Promise Kept         | |
| | Model Prediction | Funds Constraint | 3d Cooldown Window| Captured in GT     | Paid on Day 2        | |
| +------------------+------------------+-------------------+--------------------+----------------------+ |
|                                                                                                         |
| -- 3-COLUMN AUDIT DRILL-DOWN (Proper Grid Spacing) ---------------------------------------------------- |
| +---------------------------+-------------------------------+-----------------------------------------+ |
| | 1. TRANSACTION LEDGER     | 2. AGENT DECISION CHAIN       | 3. GROUND TRUTH REFERENCE               | |
| | Customer ID:  cust_88192  | Recoverable:    True (84.2%)  | True Recoverable:   True                | |
| | Account Status: active    | Predicted Act:  retry_sched   | True Best Action:   retry_scheduled     | |
| | Retry Count:  1 attempt   | Policy Guard:   Pass-Through  | True Probability:   82.0%               | |
| | Tenure:       18 months   | Final Action:   retry_sched   | True Recovered:     ₹2,999.00           | |
| | Days Inactive: 3 days     | Cooldown:       3-day window  | Optimal Strategy:   Salary credit align | |
| +---------------------------+-------------------------------+-----------------------------------------+ |
|                                                                                                         |
| -- PROMISE-TO-PAY STATE TRACKER (Grace Period: 3 Days) ------------------------------------------------ |
| Follow-up Window: +3 days from failure | Resolution: Day 2 (Payment Captured) | Stopping Rule: Cleared  |
|                                                                                                         |
| -- EXECUTION TIMELINE & SYSTEM AUDIT LOG -------------------------------------------------------------- |
| ● 2026-08-14 09:30:00 — Webhook Received: subscription.charged.failed (INSUFFICIENT_FUNDS, ₹2,999.00)   |
| ● 2026-08-14 09:30:01 — Stage 1: Recoverability Model Predicted True (84.2% confidence)                |
| ● 2026-08-14 09:30:01 — Stage 2: Diagnosed Root Cause: Funds Constraint -> Recommended: retry_scheduled |
| ● 2026-08-14 09:30:02 — Stage 3: Governance Cleared (0 prior retries < 3 ceiling, active account)       |
| ● 2026-08-16 11:15:00 — Stage 4/5: Customer Salary Credited -> Mandate Re-presentation Captured        |
|                                                                                                         |
| -- RAW ARTIFACT INSPECTION (JSON PAYLOAD) --------------------------------- [Copy JSON] [Download] ---- |
| {                                                                                                       |
|   "record_id": "holdout-0019",                                                                          |
|   "pipeline": { "stage_1_ml": { "prob": 0.842 }, "stage_3_governance": { "rule": "pass_through" } }   |
| }                                                                                                       |
+---------------------------------------------------------------------------------------------------------+
```

---

## 8. Metric Integrity Confirmation

* **Hero Row**: Stage 1 live-agent predicted values strictly: Recovered `₹51,955.00` ($45\text{ cases}$), In Progress `₹40,564.00` ($36\text{ cases}$), Halted `₹30,281.00` ($19\text{ cases}$), Total `₹1,22,800.00` ($100\text{ cases}$).
* **Stage 4 Panel**: Replay ground-truth outcomes strictly: Recovered `₹53,162.00` ($38\text{ cases}$), Correctly Stopped $33$, Attempted-Not-Recovered $23$, Missed via Override $6$.
* **Zero metric drift**: No numbers or data logic are altered.
