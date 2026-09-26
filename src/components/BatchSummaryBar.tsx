import React from 'react';
import { DatasetPartition } from '../types/recovery';

interface BatchSummaryBarProps {
  partition: DatasetPartition;
  onSelectPartition: (partition: DatasetPartition) => void;
  totalCases: number;
}

export const BatchSummaryBar: React.FC<BatchSummaryBarProps> = ({
  partition,
  onSelectPartition,
  totalCases
}) => {
  return (
    <div className="partition-bar">
      <div className="partition-bar-left">
        <span className="partition-label">Dataset Partition:</span>
        <div className="partition-toggle-group">
          <button
            type="button"
            className={`partition-toggle-btn ${partition === 'all' ? 'active' : ''}`}
            onClick={() => onSelectPartition('all')}
          >
            All (350)
          </button>
          <button
            type="button"
            className={`partition-toggle-btn ${partition === 'train' ? 'active' : ''}`}
            onClick={() => onSelectPartition('train')}
          >
            Train 250 (Reference)
          </button>
          <button
            type="button"
            className={`partition-toggle-btn ${partition === 'holdout' ? 'active' : ''}`}
            onClick={() => onSelectPartition('holdout')}
          >
            Holdout 100 (Live Agent)
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <span className="mono" style={{ fontSize: '11px', color: 'var(--ink-secondary)' }}>
          Batch Run: <strong style={{ color: 'var(--ink-primary)' }}>#BR-2026-08B</strong>
        </span>
        <span className="mono" style={{ fontSize: '11px', color: 'var(--ink-secondary)' }}>
          Total Ingested: <strong style={{ color: 'var(--ink-primary)' }}>{totalCases} cases</strong>
        </span>
      </div>
    </div>
  );
};
