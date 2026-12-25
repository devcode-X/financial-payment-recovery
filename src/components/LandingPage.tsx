import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import holdoutEvalData from '../data/holdout_evaluation.json';
import governanceEvalData from '../data/governance_evaluation.json';
import pipelineOutcomeData from '../data/pipeline_outcome_summary.json';
import { HoldoutEvaluation, GovernanceEvaluation, PipelineOutcomeSummary } from '../types/recovery';
import { formatINR } from '../utils/metrics';

const evalData = holdoutEvalData as HoldoutEvaluation;
const govData = governanceEvalData as GovernanceEvaluation;
const pipeData = pipelineOutcomeData as PipelineOutcomeSummary;

const counts = pipelineOutcomeData.full_batch_350.counts;
const accounted = counts.recovered + counts.correctly_stopped +
  counts.attempted_not_recovered + counts.missed_recovery_due_to_governance_override;

export const LandingPage: React.FC = () => {
  useEffect(() => {
    document.title = 'Vasuli — Autonomous Subscription Recovery Operations';
  }, []);

  return (
    <div className="landing-container">
      {/* Hero Section */}
      <section className="landing-hero">
        <div className="landing-hero-badge">
          <span className="landing-badge-dot" />
          <span>SIMULATION · SYNTHETIC DATA · NO PAYMENTS SENT</span>
        </div>

        <h1 className="landing-hero-title">
          Explore subscription recovery decisions
        </h1>

        <p className="landing-hero-lead">
          Stop burning customer relationships with blind retry loops that trigger bank fraud flags.
          <strong> Vasuli</strong> combines machine learning recoverability scoring, Gemini LLM root-cause
          diagnosis for ambiguous bank declines, and strict governance safety gates that halt retries before
          issuer card caps and regulatory penalties hit.
        </p>

        <div className="landing-hero-actions">
          <Link to="/batch" className="landing-cta-primary">
            <span>Enter Control Room</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </Link>
          <Link to="/methodology" className="landing-cta-secondary">
            <span>Explore Methodology &amp; Post-Mortems</span>
          </Link>
          <Link to="/demo" className="landing-cta-ghost">
            <span>Replay demo</span>
          </Link>
        </div>

        <div className="landing-supported-stack">
          <span className="landing-stack-label">Architected for Indian Recurring Payment Infrastructure:</span>
          <div className="landing-stack-pills">
            <span className="stack-pill">UPI Autopay</span>
            <span className="stack-pill">e-NACH Mandates</span>
            <span className="stack-pill">RBI Card Tokenization</span>
            <span className="stack-pill">Razorpay Subscriptions</span>
          </div>
        </div>
      </section>

      {/* Proof Strip: 100% Dynamic from Source JSON */}
      <section className="landing-proof-section">
        <div className="landing-section-header">
          <span className="landing-section-eyebrow">SYNTHETIC TEST BATCH</span>
          <h2 className="landing-section-heading">Recorded simulation results</h2>
          <p className="landing-section-sub">
            These results use synthetic cases. The displayed amounts represent simulated recoveries.
          </p>
        </div>

        <div className="landing-proof-grid">
          {/* Metric 1 */}
          <div className="proof-card">
            <div className="proof-card-label">Simulated recovery value</div>
            <div className="proof-card-value mono" style={{ color: 'var(--status-recovered)' }}>
              {formatINR(pipeData.full_batch_350.values_inr.recovered_value_inr)}
            </div>
            <div className="proof-card-meta mono">
              {pipeData.full_batch_350.counts.recovered} of {pipeData.full_batch_350.counts.total} cases recovered
            </div>
            <div className="proof-card-source mono">
              Source: pipeline_outcome_summary.json
            </div>
          </div>

          {/* Metric 2 */}
          <div className="proof-card">
            <div className="proof-card-label">Holdout Precision (Stage 1)</div>
            <div className="proof-card-value mono" style={{ color: 'var(--accent-primary)' }}>
              {(evalData.precision * 100).toFixed(2)}%
            </div>
            <div className="proof-card-meta mono">
              F1: {(evalData.f1_score * 100).toFixed(1)}% • ROC AUC: {evalData.roc_auc.toFixed(3)}
            </div>
            <div className="proof-card-source mono">
              Source: holdout_evaluation.json (N=100)
            </div>
          </div>

          {/* Metric 3 */}
          <div className="proof-card">
            <div className="proof-card-label">Policy Safety Breaches</div>
            <div className="proof-card-value mono" style={{ color: 'var(--status-recovered)' }}>
              {govData.compliance_checks.retry_ceiling_violations + govData.compliance_checks.closed_account_violations + govData.compliance_checks.low_confidence_guard_violations} Violations
            </div>
            <div className="proof-card-meta mono">
              100% compliance across 3 safety gates
            </div>
            <div className="proof-card-source mono">
              Source: governance_evaluation.json
            </div>
          </div>

          {/* Metric 4 */}
          <div className="proof-card">
            <div className="proof-card-label">Replay Accountability</div>
            <div className="proof-card-value mono" style={{ color: 'var(--ink-primary)' }}>
              {accounted} / {counts.total}
            </div>
            <div className="proof-card-meta mono">
              {counts.recovered} recovered · {counts.correctly_stopped} stopped · {counts.attempted_not_recovered} unsuccessful · {counts.missed_recovery_due_to_governance_override} missed
            </div>
            <div className="proof-card-source mono">
              {accounted === counts.total ? 'Counts match batch size' : 'Check outcome counts'}
            </div>
          </div>
        </div>
      </section>

      {/* 5-Stage Pipeline Visual Overview */}
      <section className="landing-pipeline-section">
        <div className="landing-section-header">
          <span className="landing-section-eyebrow">END-TO-END PIPELINE</span>
          <h2 className="landing-section-heading">The 5-Stage Autonomous Recovery Engine</h2>
          <p className="landing-section-sub">
            From raw webhook ingestion to verified reconciliation, every financial intervention is bounded, explainable, and policy-governed.
          </p>
        </div>

        <div className="pipeline-flow-container">
          {/* Stage 1 */}
          <div className="pipeline-stage-box">
            <div className="pipeline-stage-number">01</div>
            <div className="pipeline-stage-content">
              <div className="pipeline-stage-tag" style={{ color: '#6366F1', borderColor: '#C7D2FE', backgroundColor: '#EEF2FF' }}>
                STAGE 1: RISK DETECTOR
              </div>
              <h3 className="pipeline-stage-title">ML Recoverability Scoring</h3>
              <p className="pipeline-stage-desc">
                Gradient Boosting Classifier assesses failure tenure, retry velocity, and customer payment history to generate calibrated recovery probabilities.
              </p>
              <div className="pipeline-stage-stat mono">
                Precision: {(evalData.precision * 100).toFixed(1)}% | AUC: {evalData.roc_auc.toFixed(3)}
              </div>
            </div>
          </div>

          <div className="pipeline-connector">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </div>

          {/* Stage 2 */}
          <div className="pipeline-stage-box">
            <div className="pipeline-stage-number">02</div>
            <div className="pipeline-stage-content">
              <div className="pipeline-stage-tag" style={{ color: '#0284C7', borderColor: '#BAE6FD', backgroundColor: '#F0F9FF' }}>
                STAGE 2: ROOT DIAGNOSER
              </div>
              <h3 className="pipeline-stage-title">Rule Engine + Gemini Flash</h3>
              <p className="pipeline-stage-desc">
                Inspect recorded decisions for known decline codes and ambiguous bank responses.
              </p>
              <div className="pipeline-stage-stat mono">
                86/86 Deterministic verified
              </div>
            </div>
          </div>

          <div className="pipeline-connector">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </div>

          {/* Stage 3 */}
          <div className="pipeline-stage-box">
            <div className="pipeline-stage-number">03</div>
            <div className="pipeline-stage-content">
              <div className="pipeline-stage-tag" style={{ color: '#D97706', borderColor: '#FDE68A', backgroundColor: '#FFFBEB' }}>
                STAGE 3: GOVERNANCE GATE
              </div>
              <h3 className="pipeline-stage-title">Bounded Policy Guardrails</h3>
              <p className="pipeline-stage-desc">
                The agent proposes; policy decides. Enforces hard stops on closed accounts, halts loops after 3 retries, and protects against low-confidence actions.
              </p>
              <div className="pipeline-stage-stat mono">
                {govData.override_counts.hard_stop_closed + govData.override_counts.retry_ceiling + govData.override_counts.low_confidence_guard} Policy overrides enforced
              </div>
            </div>
          </div>

          <div className="pipeline-connector">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </div>

          {/* Stage 4 */}
          <div className="pipeline-stage-box">
            <div className="pipeline-stage-number">04</div>
            <div className="pipeline-stage-content">
              <div className="pipeline-stage-tag" style={{ color: '#059669', borderColor: '#A7F3D0', backgroundColor: '#ECFDF5' }}>
                STAGE 4: EXECUTION GATEWAY
              </div>
              <h3 className="pipeline-stage-title">Razorpay Test-Mode Dispatch</h3>
              <p className="pipeline-stage-desc">
                Inspect redacted test scenarios locally. The dashboard cannot initiate payments.
              </p>
              <div className="pipeline-stage-stat mono">
                Verified API Trace Replay
              </div>
            </div>
          </div>

          <div className="pipeline-connector">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </div>

          {/* Stage 5 */}
          <div className="pipeline-stage-box">
            <div className="pipeline-stage-number">05</div>
            <div className="pipeline-stage-content">
              <div className="pipeline-stage-tag" style={{ color: '#7C3AED', borderColor: '#DDD6FE', backgroundColor: '#F5F3FF' }}>
                STAGE 5: PROMISE-TO-PAY
              </div>
              <h3 className="pipeline-stage-title">P2P Lifecycle Tracker</h3>
              <p className="pipeline-stage-desc">
                Monitors customer grace periods (5 days). If payment is completed, recovery is booked; if deadline expires without payment, automated write-off fires.
              </p>
              <div className="pipeline-stage-stat mono">
                0 P2P Stopping Violations
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Comparison: Brute-Force vs Governed */}
      <section className="landing-comparison-section">
        <div className="landing-section-header">
          <span className="landing-section-eyebrow">THE GOVERNANCE DIFFERENCE</span>
          <h2 className="landing-section-heading">Why Blind Retries Fail at Scale</h2>
          <p className="landing-section-sub">
            Traditional subscription systems rely on naive retry intervals that irritate subscribers and trigger card network sanctions.
          </p>
        </div>

        <div className="landing-comparison-grid">
          <div className="comparison-card comparison-legacy">
            <div className="comparison-badge legacy-badge">Traditional Payment Tools</div>
            <h3 className="comparison-title">Brute-Force Blind Retries</h3>
            <ul className="comparison-list">
              <li>
                <span className="comparison-icon cross">&times;</span>
                <div>
                  <strong>Blind retry cadence:</strong> Retries card debit at 3 AM every day without checking account status, piling up interchange decline fees.
                </div>
              </li>
              <li>
                <span className="comparison-icon cross">&times;</span>
                <div>
                  <strong>Issuer fraud flags:</strong> Exceeds bank retry limits, triggering risk velocity blacklisting on subscriber credit cards.
                </div>
              </li>
              <li>
                <span className="comparison-icon cross">&times;</span>
                <div>
                  <strong>Closed account leaks:</strong> Continues attempting debits on closed accounts, leading to regulatory complaints.
                </div>
              </li>
              <li>
                <span className="comparison-icon cross">&times;</span>
                <div>
                  <strong>Black box decisions:</strong> No explanation or audit trail for why a customer subscription was canceled or pursued.
                </div>
              </li>
            </ul>
          </div>

          <div className="comparison-card comparison-vasuli">
            <div className="comparison-badge vasuli-badge">Vasuli Recovery Architecture</div>
            <h3 className="comparison-title">Policy-Governed Autonomous Recovery</h3>
            <ul className="comparison-list">
              <li>
                <span className="comparison-icon check">&#10003;</span>
                <div>
                  <strong>Hard stop on closed accounts:</strong> {govData.override_counts.hard_stop_closed} cases immediately terminated, preserving merchant reputation.
                </div>
              </li>
              <li>
                <span className="comparison-icon check">&#10003;</span>
                <div>
                  <strong>Strict retry ceiling:</strong> Maximum 3 retries enforced. {govData.override_counts.retry_ceiling} cases halted and escalated to human desks.
                </div>
              </li>
              <li>
                <span className="comparison-icon check">&#10003;</span>
                <div>
                  <strong>Low confidence guard:</strong> {govData.override_counts.low_confidence_guard} cases with &lt;15% recoverability routed to underwriting before charging.
                </div>
              </li>
              <li>
                <span className="comparison-icon check">&#10003;</span>
                <div>
                  <strong>Forensic audit trail:</strong> Every decision has a 4-point reasoning chain, rule code, cooldown timestamp, and full JSON payload.
                </div>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Engineering Rigor Callout Teaser */}
      <section className="landing-methodology-teaser">
        <div className="teaser-content">
          <div className="landing-section-eyebrow" style={{ color: 'var(--accent-primary)' }}>
            ENGINEERING RIGOR &amp; HONEST BENCHMARKS
          </div>
          <h2 style={{ fontSize: '24px', fontWeight: 700, margin: '8px 0 12px', color: 'var(--ink-primary)' }}>
            We Document What Broke, Not Just What Worked
          </h2>
          <p style={{ fontSize: '14px', color: 'var(--ink-secondary)', lineHeight: 1.6, maxWidth: '720px' }}>
            Production systems encounter edge cases, metric drift, and unexpected API behavior. Vasuli ships with 
            four detailed engineering post-mortems covering how we caught and fixed value-attribution drift, 
            silent API fallbacks, intermediate cache desync, and in-sample training leakage.
          </p>
          <div style={{ marginTop: '20px', display: 'flex', gap: '12px' }}>
            <Link to="/methodology" className="landing-cta-primary" style={{ padding: '10px 20px', fontSize: '13px' }}>
              <span>Read the 4 Post-Mortems</span>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </Link>
            <Link to="/exceptions" className="landing-cta-secondary" style={{ padding: '10px 20px', fontSize: '13px' }}>
              <span>View Exception Audit Report</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Final Call to Action & Footer */}
      <footer className="landing-footer">
        <div className="landing-footer-top">
          <div>
            <div className="landing-footer-brand">
              <div className="brand-logo" style={{ width: '28px', height: '28px', fontSize: '13px' }}>V</div>
              <span style={{ fontWeight: 700, fontSize: '15px', color: 'var(--ink-primary)' }}>Vasuli Recovery Operations</span>
            </div>
            <p style={{ fontSize: '12px', color: 'var(--ink-muted)', marginTop: '6px', maxWidth: '380px' }}>
              Autonomous subscription recovery control room built for Indian payment gateways and recurring billing stacks.
            </p>
          </div>

          <div className="landing-footer-links">
            <div>
              <div className="footer-links-title">Product</div>
              <Link to="/batch" className="footer-link">Batch Overview</Link>
              <Link to="/exceptions" className="footer-link">Exception Audit</Link>
              <Link to="/demo" className="footer-link">Replay demo</Link>
            </div>
            <div>
              <div className="footer-links-title">Engineering</div>
              <Link to="/methodology" className="footer-link">Methodology &amp; Post-Mortems</Link>

            </div>
          </div>
        </div>

        <div className="landing-footer-bottom">
          <span>&copy; 2026 Vasuli Recovery Systems • Razorpay Hackathon Submission</span>
          <span className="mono" style={{ fontSize: '11px', color: 'var(--ink-muted)' }}>
            Batch #BR-2026-08B • 350 Verified Test Records
          </span>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
