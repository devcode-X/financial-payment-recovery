import React, { useState } from 'react';
import { RecoveryCase, RecoveryStatus } from '../types/recovery';
import { formatINR, generateDeclineNarrative } from '../utils/metrics';

interface CaseDetailViewProps {
  recoveryCase: RecoveryCase;
  onBack: () => void;
}

export const CaseDetailView: React.FC<CaseDetailViewProps> = ({
  recoveryCase,
  onBack
}) => {
  const [copied, setCopied] = useState(false);

  const getStatusPillClass = (status: RecoveryStatus) => {
    switch (status) {
      case 'RECOVERED':
        return 'status-recovered';
      case 'IN PROGRESS':
        return 'status-inprogress';
      case 'HALTED':
        return 'status-halted';
      default:
        return '';
    }
  };

  const handleCopyPayload = () => {
    navigator.clipboard.writeText(JSON.stringify(recoveryCase.raw_payload, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadPayload = () => {
    const blob = new Blob([JSON.stringify(recoveryCase.raw_payload, null, 2)], {
      type: 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${recoveryCase.record_id}_audit_trace.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const plainDeclineSummary = generateDeclineNarrative(recoveryCase);

  return (
    <div className="case-detail-container">
      {/* Top Header Navigation & Status Bar */}
      <div className="case-detail-top">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button type="button" className="drill-btn" onClick={onBack}>
            &larr; Back
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px' }}>
            <a href="#/batch" style={{ color: 'var(--accent-primary)', textDecoration: 'none', fontWeight: 500 }}>
              Batch Overview
            </a>
            <span style={{ color: 'var(--ink-disabled)' }}>/</span>
            <a href="#/exceptions" style={{ color: 'var(--ink-secondary)', textDecoration: 'none' }}>
              Exception Audit
            </a>
            <span style={{ color: 'var(--ink-disabled)' }}>/</span>
            <span className="mono" style={{ fontSize: '13px', fontWeight: 700, color: 'var(--ink-primary)' }}>
              {recoveryCase.record_id}
            </span>
            <span className="mono" style={{ fontSize: '11px', color: 'var(--ink-muted)', marginLeft: '4px' }}>
              [{recoveryCase.split.toUpperCase()} PARTITION]
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span className="mono" style={{ fontSize: '16px', fontWeight: 700, color: 'var(--ink-primary)' }}>
            {formatINR(recoveryCase.subscription_amount_inr)}
          </span>
          <span className={`status-pill ${getStatusPillClass(recoveryCase.status)}`}>
            {recoveryCase.status}
          </span>
        </div>
      </div>

      {/* =========================================================================
          1. "WHAT HAPPENED" — Plain-language narrative summary of the decline
         ========================================================================= */}
      <section className="narrative-section">
        <div className="narrative-section-header">
          <div className="narrative-step-badge">1</div>
          <h2 className="narrative-title">What happened</h2>
          <span className="narrative-tag">INCIDENT SUMMARY</span>
        </div>

        <div className="narrative-summary-card">
          <div className="narrative-highlight-box">
            <div className="narrative-pulse-dot" />
            <p className="narrative-text">
              {plainDeclineSummary}
            </p>
          </div>

          <div className="narrative-meta-grid">
            <div className="narrative-meta-item">
              <span className="narrative-meta-label">Decline Reason Code</span>
              <span className="narrative-meta-value mono" style={{ color: 'var(--status-missed)' }}>
                {recoveryCase.decline_reason_code}
              </span>
            </div>
            <div className="narrative-meta-item">
              <span className="narrative-meta-label">Gateway Decline Detail</span>
              <span className="narrative-meta-value">{recoveryCase.decline_explanation}</span>
            </div>
            <div className="narrative-meta-item">
              <span className="narrative-meta-label">Failure Timestamp</span>
              <span className="narrative-meta-value mono">{recoveryCase.failure_timestamp}</span>
            </div>
            <div className="narrative-meta-item">
              <span className="narrative-meta-label">Mandate / Subscription</span>
              <span className="narrative-meta-value mono">{recoveryCase.mandate_id} • {recoveryCase.subscription_id}</span>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          2. "WHAT WE KNOW" — Transaction Ledger Metrics & Historical Context
         ========================================================================= */}
      <section className="narrative-section">
        <div className="narrative-section-header">
          <div className="narrative-step-badge">2</div>
          <h2 className="narrative-title">What we know</h2>
          <span className="narrative-tag">TRANSACTION LEDGER METRICS &amp; CONTEXT</span>
        </div>

        <div className="case-grid-2col">
          {/* Panel: Transaction Ledger Metrics */}
          <div className="case-panel">
            <div className="case-panel-title">Transaction Ledger Metrics</div>
            
            <div className="kv-row">
              <span className="kv-key">Customer ID</span>
              <span className="kv-val mono">{recoveryCase.customer_id}</span>
            </div>

            <div className="kv-row">
              <span className="kv-key">Account Status</span>
              <span className="kv-val" style={{ textTransform: 'capitalize' }}>
                {recoveryCase.account_status}
              </span>
            </div>

            <div className="kv-row">
              <span className="kv-key">Gateway Channel</span>
              <span className="kv-val mono">Razorpay Test Mode</span>
            </div>

            <div className="kv-row">
              <span className="kv-key">Customer Tenure</span>
              <span className="kv-val mono">{recoveryCase.tenure_months} months</span>
            </div>

            <div className="kv-row">
              <span className="kv-key">Decline Reason Code</span>
              <span className="kv-val mono" style={{ color: 'var(--status-missed)' }}>
                {recoveryCase.decline_reason_code}
              </span>
            </div>

            <div className="kv-row">
              <span className="kv-key">Payment Ratio</span>
              <span className="kv-val mono">
                {recoveryCase.past_successful_payments} succ / {recoveryCase.past_failed_payments} fail
              </span>
            </div>

            <div className="kv-row">
              <span className="kv-key">Retry Attempts</span>
              <span className="kv-val mono">{recoveryCase.retry_count_so_far}</span>
            </div>

            <div className="kv-row" style={{ borderBottom: 'none' }}>
              <span className="kv-key">Days Since Success</span>
              <span className="kv-val mono">{recoveryCase.days_since_last_success}d</span>
            </div>
          </div>

          {/* Panel: Ground Truth Reference Benchmark */}
          <div className="case-panel">
            <div className="case-panel-title">Ground Truth Reference Benchmark</div>

            <div className="kv-row">
              <span className="kv-key">True Recoverable</span>
              <span className="kv-val mono">
                {recoveryCase.true_is_recoverable ? 'TRUE' : 'FALSE'}
              </span>
            </div>

            <div className="kv-row">
              <span className="kv-key">True Best Action</span>
              <span className="kv-val mono">{recoveryCase.true_best_action}</span>
            </div>

            <div className="kv-row">
              <span className="kv-key">True Action Description</span>
              <span className="kv-val" style={{ fontSize: '11px', color: 'var(--ink-secondary)' }}>
                {recoveryCase.true_best_action_desc}
              </span>
            </div>

            <div className="kv-row">
              <span className="kv-key">True Probability</span>
              <span className="kv-val mono">{(recoveryCase.true_recovery_probability * 100).toFixed(1)}%</span>
            </div>

            <div className="kv-row">
              <span className="kv-key">True Recovered Amount</span>
              <span className="kv-val mono" style={{ color: 'var(--status-recovered)' }}>
                {formatINR(recoveryCase.true_recovered_amount_inr)}
              </span>
            </div>

            <div className="kv-row">
              <span className="kv-key">True Days to Recovery</span>
              <span className="kv-val mono">
                {recoveryCase.true_days_to_recovery !== null ? `${recoveryCase.true_days_to_recovery} days` : 'N/A'}
              </span>
            </div>

            <div className="kv-row" style={{ borderBottom: 'none' }}>
              <span className="kv-key">Historical Pipeline Status</span>
              <span className="kv-val mono" style={{ fontSize: '11px', color: 'var(--ink-secondary)' }}>
                {recoveryCase.pipeline_outcome}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          3. "WHY WE STOPPED / WHAT WE DECIDED" — Stage 1→2→3 reasoning chain
         ========================================================================= */}
      <section className="narrative-section">
        <div className="narrative-section-header">
          <div className="narrative-step-badge">3</div>
          <h2 className="narrative-title">Why we stopped / what we decided</h2>
          <span className="narrative-tag">STAGE 1 &rarr; 2 &rarr; 3 DECISION NARRATIVE</span>
        </div>

        {/* 5-Stage Pipeline Execution Path (Breadcrumb) */}
        <div className="case-panel" style={{ backgroundColor: '#FFFFFF', marginBottom: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span className="mono" style={{ fontSize: '11px', fontWeight: 700, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Pipeline Execution Path: {recoveryCase.split === 'holdout' ? 'Full 5-Stage Active Agent Pipeline' : 'Reference Mode + Stage 3 Visible Governance'}
            </span>
            <span className="mono" style={{ fontSize: '10.5px', color: recoveryCase.split === 'holdout' ? 'var(--accent-primary)' : 'var(--status-inprogress)', fontWeight: 600 }}>
              {recoveryCase.split === 'holdout' ? 'Unseen Holdout Inference' : 'Training Data (In-Sample Leakage Prevented)'}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '10px' }}>
            {/* Stage 1: Risk Detector */}
            <div
              style={{
                padding: '8px 10px',
                borderRadius: '6px',
                backgroundColor: recoveryCase.has_prediction ? 'var(--bg-surface-2)' : '#F8F9FC',
                border: `1px solid ${recoveryCase.has_prediction ? 'var(--accent-border)' : 'var(--border-subtle)'}`
              }}
            >
              <div style={{ fontSize: '10px', color: 'var(--ink-muted)', fontWeight: 600 }}>STAGE 1</div>
              <div style={{ fontSize: '11.5px', fontWeight: 700, color: recoveryCase.has_prediction ? 'var(--accent-primary)' : 'var(--ink-secondary)' }}>
                Risk Detector
              </div>
              <div className="mono" style={{ fontSize: '10.5px', color: 'var(--ink-secondary)', marginTop: '2px' }}>
                {recoveryCase.has_prediction
                  ? `${(recoveryCase.predicted_recovery_probability! * 100).toFixed(0)}% Prob`
                  : 'Ground Truth'}
              </div>
            </div>

            {/* Stage 2: Root-Cause Diagnoser */}
            <div
              style={{
                padding: '8px 10px',
                borderRadius: '6px',
                backgroundColor: recoveryCase.has_prediction ? 'rgba(2, 132, 199, 0.08)' : '#F8F9FC',
                border: `1px solid ${recoveryCase.has_prediction ? 'rgba(2, 132, 199, 0.25)' : 'var(--border-subtle)'}`
              }}
            >
              <div style={{ fontSize: '10px', color: 'var(--ink-muted)', fontWeight: 600 }}>STAGE 2</div>
              <div style={{ fontSize: '11.5px', fontWeight: 700, color: recoveryCase.has_prediction ? '#0284C7' : 'var(--ink-secondary)' }}>
                Root Diagnoser
              </div>
              <div className="mono" style={{ fontSize: '10.5px', color: 'var(--ink-secondary)', marginTop: '2px' }}>
                {recoveryCase.has_prediction ? recoveryCase.predicted_action : recoveryCase.true_best_action}
              </div>
            </div>

            {/* Stage 3: Governance Gate */}
            <div
              style={{
                padding: '8px 10px',
                borderRadius: '6px',
                backgroundColor: recoveryCase.override_rule_fired !== 'none' ? 'rgba(55, 48, 163, 0.08)' : '#F8F9FC',
                border: `1px solid ${recoveryCase.override_rule_fired !== 'none' ? 'rgba(55, 48, 163, 0.25)' : 'var(--border-subtle)'}`
              }}
            >
              <div style={{ fontSize: '10px', color: 'var(--ink-muted)', fontWeight: 600 }}>STAGE 3</div>
              <div style={{ fontSize: '11.5px', fontWeight: 700, color: recoveryCase.override_rule_fired !== 'none' ? '#3730A3' : 'var(--ink-secondary)' }}>
                Governance Gate
              </div>
              <div className="mono" style={{ fontSize: '10.5px', color: 'var(--ink-secondary)', marginTop: '2px' }}>
                {recoveryCase.override_rule_fired === 'none' ? 'Pass-Through' : `[${recoveryCase.override_rule_fired}]`}
              </div>
            </div>

            {/* Stage 4: Historical Outcome Replay */}
            <div
              style={{
                padding: '8px 10px',
                borderRadius: '6px',
                backgroundColor: 'rgba(5, 150, 105, 0.08)',
                border: '1px solid rgba(5, 150, 105, 0.25)'
              }}
            >
              <div style={{ fontSize: '10px', color: 'var(--ink-muted)', fontWeight: 600 }}>STAGE 4</div>
              <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#059669' }}>
                Outcome Replay
              </div>
              <div className="mono" style={{ fontSize: '10.5px', color: 'var(--ink-secondary)', marginTop: '2px' }}>
                {recoveryCase.pipeline_outcome}
              </div>
            </div>

            {/* Stage 5: Promise-to-Pay Tracker */}
            <div
              style={{
                padding: '8px 10px',
                borderRadius: '6px',
                backgroundColor: recoveryCase.p2p_tracked ? 'rgba(109, 40, 217, 0.08)' : '#F8F9FC',
                border: `1px solid ${recoveryCase.p2p_tracked ? 'rgba(109, 40, 217, 0.25)' : 'var(--border-subtle)'}`
              }}
            >
              <div style={{ fontSize: '10px', color: 'var(--ink-muted)', fontWeight: 600 }}>STAGE 5</div>
              <div style={{ fontSize: '11.5px', fontWeight: 700, color: recoveryCase.p2p_tracked ? 'var(--accent-primary)' : 'var(--ink-muted)' }}>
                P2P Tracker
              </div>
              <div className="mono" style={{ fontSize: '10.5px', color: 'var(--ink-secondary)', marginTop: '2px' }}>
                {recoveryCase.p2p_tracked ? recoveryCase.p2p_promise_state : 'Not Applicable'}
              </div>
            </div>
          </div>
        </div>

        {/* Live Agent Decision Chain Detail */}
        <div className="case-panel" style={{ borderColor: recoveryCase.has_prediction ? 'var(--accent-border)' : undefined }}>
          <div className="case-panel-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Stage 1 &rarr; Stage 2 &rarr; Stage 3 Agent Decision Chain</span>
            <span className="mono" style={{ fontSize: '10.5px', color: 'var(--accent-primary)', fontWeight: 600 }}>
              {recoveryCase.has_prediction ? 'Live Inference Pipeline' : 'Reference Mode'}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
            <div>
              <div className="kv-row">
                <span className="kv-key">Stage 1 Recoverable</span>
                <span className="kv-val mono">
                  {recoveryCase.has_prediction
                    ? recoveryCase.predicted_is_recoverable ? 'TRUE (Recoverable)' : 'FALSE (Unrecoverable)'
                    : '—'}
                </span>
              </div>

              <div className="kv-row">
                <span className="kv-key">Stage 1 Probability</span>
                <span className="kv-val mono">
                  {recoveryCase.has_prediction && recoveryCase.predicted_recovery_probability !== null
                    ? `${(recoveryCase.predicted_recovery_probability * 100).toFixed(1)}%`
                    : '—'}
                </span>
              </div>

              <div className="kv-row">
                <span className="kv-key">Stage 2 Diagnosed Action</span>
                <span className="kv-val mono" style={{ color: 'var(--accent-primary)', fontWeight: 700 }}>
                  {recoveryCase.has_prediction ? recoveryCase.predicted_action : recoveryCase.true_best_action}
                </span>
              </div>
            </div>

            <div>
              <div className="kv-row">
                <span className="kv-key">Stage 3 Governance Guard</span>
                <span className="kv-val mono" style={{ color: recoveryCase.override_rule_fired !== 'none' ? '#3730A3' : 'var(--status-recovered)' }}>
                  {recoveryCase.override_rule_fired === 'none' ? 'Pass-Through' : `[${recoveryCase.override_rule_fired}]`}
                </span>
              </div>

              <div className="kv-row">
                <span className="kv-key">Final Bounded Action</span>
                <span className="kv-val mono" style={{ color: 'var(--ink-primary)', fontWeight: 700 }}>
                  {recoveryCase.final_action}
                </span>
              </div>

              <div className="kv-row" style={{ borderBottom: 'none' }}>
                <span className="kv-key">Cooldown Window</span>
                <span className="kv-val mono" style={{ fontSize: '11px' }}>
                  {recoveryCase.cooldown_window}
                </span>
              </div>
            </div>
          </div>

          {recoveryCase.diagnoser_rationale && (
            <div style={{ marginTop: '6px', padding: '8px 12px', backgroundColor: 'var(--bg-canvas)', borderRadius: '6px', border: '1px solid var(--border-subtle)' }}>
              <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--ink-muted)' }}>Diagnoser Rationale: </span>
              <span style={{ fontSize: '11.5px', color: 'var(--ink-primary)' }}>{recoveryCase.diagnoser_rationale}</span>
            </div>
          )}

          {recoveryCase.full_reasoning_chain && (
            <div style={{ padding: '8px 12px', backgroundColor: 'var(--bg-surface-2)', borderRadius: '6px', border: '1px solid var(--accent-border)' }}>
              <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--accent-primary)' }}>Full Decision Narrative: </span>
              <span className="mono" style={{ fontSize: '11.5px', color: 'var(--ink-primary)' }}>{recoveryCase.full_reasoning_chain}</span>
            </div>
          )}
        </div>
      </section>

      {/* =========================================================================
          4. "WHAT HAPPENED NEXT" — Stage 4 outcome + Stage 5 promise-to-pay + timeline
         ========================================================================= */}
      <section className="narrative-section">
        <div className="narrative-section-header">
          <div className="narrative-step-badge">4</div>
          <h2 className="narrative-title">What happened next</h2>
          <span className="narrative-tag">OUTCOME REPLAY &amp; PROMISE-TO-PAY TIMELINE</span>
        </div>

        {/* Stage 4 Outcome Box */}
        <div className="case-panel" style={{ backgroundColor: recoveryCase.pipeline_outcome === 'recovered' ? 'rgba(5, 150, 105, 0.04)' : undefined, borderColor: recoveryCase.pipeline_outcome === 'recovered' ? 'rgba(5, 150, 105, 0.3)' : undefined }}>
          <div className="case-panel-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Stage 4: Historical Outcome Replay</span>
            <span className={`status-pill ${getStatusPillClass(recoveryCase.status)}`}>
              {recoveryCase.status}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
            <div className="kv-row">
              <span className="kv-key">Pipeline Outcome</span>
              <span className="kv-val mono" style={{ textTransform: 'capitalize' }}>
                {recoveryCase.pipeline_outcome}
              </span>
            </div>
            <div className="kv-row">
              <span className="kv-key">Recovered Amount</span>
              <span className="kv-val mono" style={{ color: 'var(--status-recovered)', fontWeight: 700 }}>
                {formatINR(recoveryCase.pipeline_recovered_amount || recoveryCase.true_recovered_amount_inr)}
              </span>
            </div>
            <div className="kv-row">
              <span className="kv-key">Days to Resolution</span>
              <span className="kv-val mono">
                {recoveryCase.true_days_to_recovery !== null ? `${recoveryCase.true_days_to_recovery} days` : 'N/A'}
              </span>
            </div>
          </div>
        </div>

        {/* Promise-to-Pay State Tracker Card (Stage 5) */}
        {recoveryCase.p2p_tracked && (
          <div className="case-panel" style={{ backgroundColor: 'rgba(109, 40, 217, 0.03)', borderColor: 'var(--accent-border)' }}>
            <div className="case-panel-title" style={{ color: 'var(--accent-primary)' }}>
              Stage 5: Promise-to-Pay State Tracking &amp; Stopping Rule Execution
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
              <div className="kv-row">
                <span className="kv-key">Follow-up Window</span>
                <span className="kv-val mono">{recoveryCase.p2p_deadline} ({recoveryCase.p2p_grace_period_days} days)</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Promise State</span>
                <span className="kv-val mono" style={{ color: recoveryCase.p2p_promise_state?.startsWith('promise kept') ? 'var(--status-recovered)' : 'var(--status-missed)' }}>
                  {recoveryCase.p2p_promise_state}
                </span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Stopping Rule Enforced</span>
                <span className="kv-val mono">{recoveryCase.p2p_stopping_rule_fired ? 'Yes (Halted)' : 'No (Payment Cleared)'}</span>
              </div>
            </div>
            <p style={{ fontSize: '12px', color: 'var(--ink-secondary)', margin: '4px 0 0 0' }}>
              {recoveryCase.p2p_detail}
            </p>
          </div>
        )}

        {/* Execution Timeline & Audit Log */}
        <div className="case-panel">
          <div className="case-panel-title">Execution Timeline &amp; System Audit Log</div>
          <div className="timeline-feed">
            {recoveryCase.timeline.map((evt, idx) => (
              <div key={idx} className="timeline-item">
                <div className="timeline-node" />
                <div className="timeline-content">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 600, fontSize: '12px', color: 'var(--ink-primary)' }}>{evt.title}</span>
                    <span className="timeline-ts mono">{evt.timestamp}</span>
                  </div>
                  <div className="timeline-text">{evt.detail}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Raw Payload JSON Viewer */}
        <div className="case-panel">
          <div className="case-panel-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Raw Audit Artifact (JSON Trace Payload)</span>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" className="drill-btn" onClick={handleCopyPayload}>
                {copied ? '✓ Copied' : 'Copy JSON'}
              </button>
              <button type="button" className="drill-btn" onClick={handleDownloadPayload}>
                Download Trace &darr;
              </button>
            </div>
          </div>
          <pre className="json-viewer">
            {JSON.stringify(recoveryCase.raw_payload, null, 2)}
          </pre>
        </div>
      </section>
    </div>
  );
};

export default CaseDetailView;
