import React from 'react';
import { PartitionMetrics } from '../types/recovery';
import { formatINR } from '../utils/metrics';

interface HeroMetricsProps {
  metrics: PartitionMetrics;
}

export const HeroMetrics: React.FC<HeroMetricsProps> = ({ metrics }) => {
  return (
    <div className="hero-grid">
      {/* 1. Recovered Value */}
      <div className="hero-card hero-recovered">
        <div className="hero-card-header">
          <span className="hero-card-title">Predicted Recovered Value</span>
          <span className="status-pill status-recovered">{metrics.recoveryRateByValue.toFixed(1)}%</span>
        </div>
        <div className="hero-card-value mono">
          {formatINR(metrics.recoveredValue)}
        </div>
        <div className="hero-card-sub">
          <span>{metrics.recoveredCount} cases predicted recoverable</span>
        </div>
      </div>

      {/* 2. In Progress */}
      <div className="hero-card hero-inprogress">
        <div className="hero-card-header">
          <span className="hero-card-title">In Progress Follow-Up</span>
          <span className="status-pill status-inprogress">{metrics.inProgressCount} Cases</span>
        </div>
        <div className="hero-card-value mono">
          {formatINR(metrics.inProgressValue)}
        </div>
        <div className="hero-card-sub">
          <span>Active retries & update nudges</span>
        </div>
      </div>

      {/* 3. Halted */}
      <div className="hero-card hero-halted">
        <div className="hero-card-header">
          <span className="hero-card-title">Halted / Written Off</span>
          <span className="status-pill status-halted">{metrics.haltedCount} Cases</span>
        </div>
        <div className="hero-card-value mono">
          {formatINR(metrics.haltedValue)}
        </div>
        <div className="hero-card-sub">
          <span>Unrecoverable / closed accounts</span>
        </div>
      </div>

      {/* 4. Total Value at Risk */}
      <div className="hero-card hero-total">
        <div className="hero-card-header">
          <span className="hero-card-title">Total Amount at Risk</span>
          <span className="mono" style={{ fontSize: '11px', color: 'var(--ink-secondary)' }}>{metrics.totalCount} Cases</span>
        </div>
        <div className="hero-card-value mono">
          {formatINR(metrics.totalAtRisk)}
        </div>
        <div className="hero-card-sub">
          <span>Batch mandate debit failures</span>
        </div>
      </div>
    </div>
  );
};
