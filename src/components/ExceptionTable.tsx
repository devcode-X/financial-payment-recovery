import React, { useState, useMemo } from 'react';
import { RecoveryCase, DatasetPartition } from '../types/recovery';
import { formatINR, computeExceptionHighlights } from '../utils/metrics';

interface ExceptionTableProps {
  cases: RecoveryCase[];
  partition: DatasetPartition;
  onSelectCase: (c: RecoveryCase) => void;
}

export type TileFilterType = 'NONE' | 'LARGEST' | 'MOST_COMMON' | 'NEEDS_HUMAN' | 'OLDEST';

export const ExceptionTable: React.FC<ExceptionTableProps> = ({
  cases,
  partition,
  onSelectCase
}) => {
  const [activeTileFilter, setActiveTileFilter] = useState<TileFilterType>('NONE');
  const [searchTerm, setSearchTerm] = useState('');

  const allExceptionCases = useMemo(() => {
    return cases.filter(c => c.is_exception && c.exception_type !== 'INTENTIONAL_OVERRIDE');
  }, [cases]);

  // Compute 4 highlight tiles from the active partition's exceptions
  const highlights = useMemo(() => {
    return computeExceptionHighlights(allExceptionCases);
  }, [allExceptionCases]);

  // Filtered exceptions based on tile filter + search term
  const filteredExceptions = useMemo(() => {
    return allExceptionCases.filter(c => {
      // 1. Tile Filter
      if (activeTileFilter === 'LARGEST' && highlights.largest) {
        if (c.record_id !== highlights.largest.record_id) return false;
      } else if (activeTileFilter === 'MOST_COMMON' && highlights.mostCommonCode) {
        if (c.decline_reason_code !== highlights.mostCommonCode.code) return false;
      } else if (activeTileFilter === 'NEEDS_HUMAN') {
        if (c.final_action !== 'escalate_human_review') return false;
      } else if (activeTileFilter === 'OLDEST' && highlights.oldest) {
        if (c.record_id !== highlights.oldest.record_id) return false;
      }

      // 2. Search Term Filter
      if (searchTerm.trim() !== '') {
        const query = searchTerm.toLowerCase();
        return (
          c.record_id.toLowerCase().includes(query) ||
          c.customer_id.toLowerCase().includes(query) ||
          c.decline_reason_code.toLowerCase().includes(query) ||
          (c.predicted_action && c.predicted_action.toLowerCase().includes(query)) ||
          c.true_best_action.toLowerCase().includes(query)
        );
      }

      return true;
    });
  }, [allExceptionCases, activeTileFilter, highlights, searchTerm]);

  const handleToggleTileFilter = (filterType: TileFilterType) => {
    setActiveTileFilter(prev => (prev === filterType ? 'NONE' : filterType));
  };

  const getExceptionTypePill = (type: string | null) => {
    switch (type) {
      case 'INTENTIONAL_OVERRIDE':
        return (
          <span
            className="status-pill"
            style={{ backgroundColor: 'rgba(99, 102, 241, 0.18)', color: '#6366F1', border: '1px solid rgba(99, 102, 241, 0.45)' }}
            title="Deliberate domain judgment: CARD_BLOCKED routed to human desk rather than futile customer nudge."
          >
            INTENTIONAL OVERRIDE
          </span>
        );
      case 'BOTH':
        return (
          <span
            className="status-pill"
            style={{ backgroundColor: 'rgba(239, 68, 68, 0.15)', color: '#DC2626', border: '1px solid rgba(239, 68, 68, 0.4)' }}
          >
            BOTH (REC + ACTION)
          </span>
        );
      case 'RECOVERABILITY':
        return (
          <span
            className="status-pill"
            style={{ backgroundColor: 'rgba(245, 158, 11, 0.15)', color: '#D97706', border: '1px solid rgba(245, 158, 11, 0.4)' }}
          >
            RECOVERABILITY
          </span>
        );
      case 'RECOMMENDED_ACTION':
        return (
          <span
            className="status-pill"
            style={{ backgroundColor: 'rgba(59, 130, 246, 0.15)', color: '#2563EB', border: '1px solid rgba(59, 130, 246, 0.4)' }}
          >
            RECOMMENDED ACTION
          </span>
        );
      default:
        return <span className="mono">—</span>;
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* 4 Exception Highlight Tiles (Computed from diagnoser & holdout predictions) */}
      <div className="exception-tiles-grid">
        {/* Tile 1: Largest */}
        <button
          type="button"
          className={`exception-tile ${activeTileFilter === 'LARGEST' ? 'active' : ''}`}
          onClick={() => handleToggleTileFilter('LARGEST')}
          disabled={!highlights.largest}
        >
          <div className="exception-tile-header">
            <span className="exception-tile-title">Largest Exposure</span>
            {activeTileFilter === 'LARGEST' && <span className="tile-active-badge">Active Filter</span>}
          </div>
          <div className="exception-tile-value mono">
            {highlights.largest ? formatINR(highlights.largest.subscription_amount_inr) : '—'}
          </div>
          <div className="exception-tile-sub mono">
            {highlights.largest ? `Case ${highlights.largest.record_id} • ${highlights.largest.decline_reason_code}` : 'No exceptions'}
          </div>
        </button>

        {/* Tile 2: Most common code */}
        <button
          type="button"
          className={`exception-tile ${activeTileFilter === 'MOST_COMMON' ? 'active' : ''}`}
          onClick={() => handleToggleTileFilter('MOST_COMMON')}
          disabled={!highlights.mostCommonCode}
        >
          <div className="exception-tile-header">
            <span className="exception-tile-title">Most Common Code</span>
            {activeTileFilter === 'MOST_COMMON' && <span className="tile-active-badge">Active Filter</span>}
          </div>
          <div className="exception-tile-value mono" style={{ fontSize: '18px' }}>
            {highlights.mostCommonCode ? highlights.mostCommonCode.code : '—'}
          </div>
          <div className="exception-tile-sub mono">
            {highlights.mostCommonCode ? `${highlights.mostCommonCode.count} exception records` : 'No exceptions'}
          </div>
        </button>

        {/* Tile 3: Needs a human */}
        <button
          type="button"
          className={`exception-tile ${activeTileFilter === 'NEEDS_HUMAN' ? 'active' : ''}`}
          onClick={() => handleToggleTileFilter('NEEDS_HUMAN')}
          disabled={highlights.needsHumanCount === 0}
        >
          <div className="exception-tile-header">
            <span className="exception-tile-title">Needs a Human</span>
            {activeTileFilter === 'NEEDS_HUMAN' && <span className="tile-active-badge">Active Filter</span>}
          </div>
          <div className="exception-tile-value mono">
            {highlights.needsHumanCount} <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--ink-muted)' }}>Cases</span>
          </div>
          <div className="exception-tile-sub">
            Escalated to human review desk
          </div>
        </button>

        {/* Tile 4: Oldest pattern */}
        <button
          type="button"
          className={`exception-tile ${activeTileFilter === 'OLDEST' ? 'active' : ''}`}
          onClick={() => handleToggleTileFilter('OLDEST')}
          disabled={!highlights.oldest}
        >
          <div className="exception-tile-header">
            <span className="exception-tile-title">Oldest Pattern</span>
            {activeTileFilter === 'OLDEST' && <span className="tile-active-badge">Active Filter</span>}
          </div>
          <div className="exception-tile-value mono" style={{ fontSize: '18px' }}>
            {highlights.oldest ? highlights.oldest.record_id : '—'}
          </div>
          <div className="exception-tile-sub mono">
            {highlights.oldest
              ? `${highlights.oldest.failure_timestamp.split('T')[0]} • ${highlights.oldest.decline_reason_code}`
              : 'No exceptions'}
          </div>
        </button>
      </div>

      {/* Exception Table Ledger Panel */}
      <div className="ledger-panel">
        <div className="ledger-toolbar">
          <div className="ledger-title-group">
            <h2 className="ledger-title">Exception &amp; Discrepancy Audit Report</h2>
            <span className="mono" style={{ color: 'var(--ink-muted)', fontSize: '11px' }}>
              Criteria: Predicted Recoverable != True OR Predicted Action != True Action ({filteredExceptions.length} of {allExceptionCases.length} records)
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {activeTileFilter !== 'NONE' && (
              <button
                type="button"
                className="drill-btn"
                style={{ backgroundColor: 'var(--accent-light)', borderColor: 'var(--accent-border)', color: 'var(--accent-primary)' }}
                onClick={() => setActiveTileFilter('NONE')}
              >
                Clear Tile Filter &times;
              </button>
            )}

            <input
              type="text"
              className="ledger-search-input"
              placeholder="Search Exception ID, Code..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {filteredExceptions.length === 0 ? (
          <div className="empty-exception-box">
            <div className="empty-exception-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            </div>
            <h3 className="empty-exception-title">
              {allExceptionCases.length === 0 ? 'Zero Active Policy Exceptions' : 'No Records Match Current Filter'}
            </h3>
            <p className="empty-exception-desc">
              {allExceptionCases.length === 0
                ? partition === 'train'
                  ? 'Train partition is operating in Reference Mode with ground truth only — no agent predictions were generated for training data.'
                  : 'Exceptions require a live agent decision to compare against ground truth — none recorded in this partition.'
                : 'Try clearing the active tile filter or modifying your search query to view exception audit records.'}
            </p>
            {activeTileFilter !== 'NONE' && (
              <button
                type="button"
                className="drill-btn"
                style={{ alignSelf: 'center', marginTop: '8px' }}
                onClick={() => {
                  setActiveTileFilter('NONE');
                  setSearchTerm('');
                }}
              >
                Reset All Filters
              </button>
            )}
          </div>
        ) : (
          <div className="table-responsive">
            <table className="audit-table">
              <thead>
                <tr>
                  <th>CASE ID</th>
                  <th>DECLINE REASON CODE</th>
                  <th className="align-center">MISMATCH TYPE</th>
                  <th className="align-center">PREDICTED REC</th>
                  <th className="align-center">TRUE REC</th>
                  <th>PREDICTED ACTION</th>
                  <th>TRUE BEST ACTION</th>
                  <th className="align-center">AUDIT DRILL</th>
                </tr>
              </thead>
              <tbody>
                {filteredExceptions.map(c => {
                  return (
                    <tr
                      key={c.record_id}
                      className="ledger-row-hoverable"
                      onClick={() => onSelectCase(c)}
                    >
                      <td className="mono" style={{ fontWeight: 600 }}>{c.record_id}</td>
                      <td>
                        <span className="mono" style={{ fontSize: '11px' }}>{c.decline_reason_code}</span>
                      </td>
                      <td className="align-center">
                        {getExceptionTypePill(c.exception_type)}
                      </td>
                      <td className="align-center">
                        <span
                          className="status-pill"
                          style={{
                            backgroundColor: c.predicted_is_recoverable ? 'rgba(245, 158, 11, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                            color: c.predicted_is_recoverable ? '#D97706' : '#DC2626',
                            border: `1px solid ${c.predicted_is_recoverable ? 'rgba(245, 158, 11, 0.4)' : 'rgba(239, 68, 68, 0.4)'}`
                          }}
                        >
                          {c.predicted_is_recoverable ? 'TRUE' : 'FALSE'}
                        </span>
                      </td>
                      <td className="align-center">
                        <span
                          className="status-pill"
                          style={{
                            backgroundColor: c.true_is_recoverable ? 'rgba(16, 185, 129, 0.15)' : 'rgba(100, 116, 139, 0.15)',
                            color: c.true_is_recoverable ? '#059669' : '#64748B',
                            border: `1px solid ${c.true_is_recoverable ? 'rgba(16, 185, 129, 0.4)' : 'rgba(100, 116, 139, 0.4)'}`
                          }}
                        >
                          {c.true_is_recoverable ? 'TRUE' : 'FALSE'}
                        </span>
                      </td>
                      <td>
                        <span className="mono" style={{ fontSize: '11px', color: '#2563EB' }}>
                          {c.predicted_action || '—'}
                        </span>
                      </td>
                      <td>
                        <span className="mono" style={{ fontSize: '11px', color: '#059669' }}>
                          {c.true_best_action}
                        </span>
                      </td>
                      <td className="align-center" onClick={e => e.stopPropagation()}>
                        <button
                          type="button"
                          className="drill-btn"
                          onClick={() => onSelectCase(c)}
                        >
                          View Record &rarr;
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ExceptionTable;
