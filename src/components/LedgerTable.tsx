import React, { useState, useMemo } from 'react';
import { RecoveryCase, RecoveryStatus, DeclineReasonCode } from '../types/recovery';
import { formatINR } from '../utils/metrics';

interface LedgerTableProps {
  cases: RecoveryCase[];
  onSelectCase: (c: RecoveryCase) => void;
  selectedDeclineCode: DeclineReasonCode | 'ALL';
}

export const LedgerTable: React.FC<LedgerTableProps> = ({
  cases,
  onSelectCase,
  selectedDeclineCode
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | RecoveryStatus>('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 15;

  const filteredCases = useMemo(() => {
    return cases.filter(c => {
      // Status filter
      if (statusFilter !== 'ALL' && c.status !== statusFilter) {
        return false;
      }
      // Decline code filter
      if (selectedDeclineCode !== 'ALL' && c.decline_reason_code !== selectedDeclineCode) {
        return false;
      }
      // Search term
      if (searchTerm.trim() !== '') {
        const query = searchTerm.toLowerCase();
        return (
          c.record_id.toLowerCase().includes(query) ||
          c.customer_id.toLowerCase().includes(query) ||
          c.decline_reason_code.toLowerCase().includes(query) ||
          c.true_best_action.toLowerCase().includes(query)
        );
      }
      return true;
    });
  }, [cases, statusFilter, selectedDeclineCode, searchTerm]);

  const totalPages = Math.ceil(filteredCases.length / pageSize) || 1;
  const paginatedCases = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredCases.slice(start, start + pageSize);
  }, [filteredCases, currentPage, pageSize]);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
    }
  };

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

  const formatActionName = (action: string) => {
    switch (action) {
      case 'retry_now':
        return 'Instant Reroute';
      case 'retry_scheduled':
        return 'Scheduled Retry';
      case 'nudge_update_method':
        return 'Update Card Link';
      case 'nudge_remandate':
        return 'Re-mandate Nudge';
      case 'escalate_human_review':
        return 'Escalate Desk';
      case 'write_off':
        return 'Terminal Write-Off';
      default:
        return action;
    }
  };

  return (
    <div className="ledger-panel">
      <div className="ledger-toolbar">
        <div className="ledger-title-group">
          <h2 className="ledger-title">Recovery Decision Audit Ledger</h2>
          <span className="mono" style={{ color: 'var(--ink-muted)', fontSize: '11px' }}>
            {filteredCases.length} records matching criteria
          </span>
        </div>

        <div className="ledger-controls">
          <input
            type="text"
            className="search-input"
            placeholder="Search Case ID, Customer, Code..."
            value={searchTerm}
            onChange={e => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
          />

          <select
            className="status-filter-select"
            value={statusFilter}
            onChange={e => {
              setStatusFilter(e.target.value as 'ALL' | RecoveryStatus);
              setCurrentPage(1);
            }}
          >
            <option value="ALL">All Statuses</option>
            <option value="RECOVERED">RECOVERED</option>
            <option value="IN PROGRESS">IN PROGRESS</option>
            <option value="HALTED">HALTED</option>
          </select>
        </div>
      </div>

      <div className="table-responsive">
        <table className="audit-table">
          <thead>
            <tr>
              <th>CASE ID</th>
              <th>MANDATE / CUSTOMER</th>
              <th className="align-right">AMOUNT</th>
              <th>DECLINE REASON</th>
              <th>REFERENCE ACTION</th>
              <th className="align-center">STATUS</th>
              <th className="align-center">AUDIT DRILL</th>
            </tr>
          </thead>
          <tbody>
            {paginatedCases.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '32px', color: 'var(--ink-muted)' }}>
                  No recovery records matched the selected filters.
                </td>
              </tr>
            ) : (
              paginatedCases.map(c => (
                <tr
                  key={c.record_id}
                  onClick={() => onSelectCase(c)}
                  style={{ cursor: 'pointer', transition: 'background-color 0.15s ease' }}
                  className="ledger-row-hoverable"
                >
                  <td className="mono" style={{ fontWeight: 600 }}>
                    {c.record_id}
                    {c.override_rule_fired === 'hard_stop_closed' && (
                      <span className="mono" style={{ fontSize: '9.5px', padding: '1px 5px', borderRadius: '3px', marginLeft: '6px', backgroundColor: 'rgba(239, 68, 68, 0.2)', color: '#F87171', border: '1px solid rgba(239, 68, 68, 0.4)' }} title="Governance Hard Stop: Account Closed">
                        CLOSED
                      </span>
                    )}
                    {c.override_rule_fired === 'retry_ceiling' && (
                      <span className="mono" style={{ fontSize: '9.5px', padding: '1px 5px', borderRadius: '3px', marginLeft: '6px', backgroundColor: 'rgba(245, 158, 11, 0.2)', color: '#FBBF24', border: '1px solid rgba(245, 158, 11, 0.4)' }} title="Governance: Retry Ceiling Reached (>=3 attempts)">
                        CEILING
                      </span>
                    )}
                    {c.override_rule_fired === 'low_confidence_guard' && (
                      <span className="mono" style={{ fontSize: '9.5px', padding: '1px 5px', borderRadius: '3px', marginLeft: '6px', backgroundColor: 'rgba(168, 85, 247, 0.2)', color: '#C084FC', border: '1px solid rgba(168, 85, 247, 0.4)' }} title="Governance: Low Confidence Guard (<15% prob)">
                        GUARD
                      </span>
                    )}
                  </td>
                  <td>
                    <span className="mono" style={{ color: 'var(--ink-secondary)' }}>{c.customer_id}</span>
                    <span style={{ color: 'var(--ink-muted)', marginLeft: '8px', fontSize: '11px' }}>
                      ({c.account_status})
                    </span>
                  </td>
                  <td className="align-right mono" style={{ fontWeight: 600 }}>
                    {formatINR(c.subscription_amount_inr)}
                  </td>
                  <td>
                    <span className="mono" style={{ fontSize: '11px', color: 'var(--ink-primary)' }}>
                      {c.decline_reason_code}
                    </span>
                  </td>
                  <td>
                    <span style={{ fontSize: '12px', color: 'var(--ink-secondary)' }}>
                      {formatActionName(c.true_best_action)}
                    </span>
                  </td>
                  <td className="align-center">
                    <span className={`status-pill ${getStatusPillClass(c.status)}`}>
                      {c.status}
                    </span>
                  </td>
                  <td className="align-center" onClick={e => e.stopPropagation()}>
                    <button
                      type="button"
                      className="drill-btn"
                      style={{ backgroundColor: 'rgba(59, 130, 246, 0.15)', borderColor: '#3B82F6', color: '#93C5FD', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      onClick={() => onSelectCase(c)}
                    >
                      View Record &rarr;
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="ledger-footer">
        <div>
          Displaying {filteredCases.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}-
          {Math.min(currentPage * pageSize, filteredCases.length)} of {filteredCases.length} cases
        </div>

        <div className="pagination-controls">
          <button
            type="button"
            className="page-btn"
            disabled={currentPage === 1}
            onClick={() => handlePageChange(currentPage - 1)}
          >
            Prev
          </button>
          <span className="mono">
            Page {currentPage} of {totalPages}
          </span>
          <button
            type="button"
            className="page-btn"
            disabled={currentPage === totalPages}
            onClick={() => handlePageChange(currentPage + 1)}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
};
