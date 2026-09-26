import React from 'react';
import { RecoveryCase, DatasetPartition } from '../types/recovery';
import { exportCasesToCSV, exportCasesToJSON } from '../utils/export';
import { FileSpreadsheet, FileJson, X, ShieldCheck } from 'lucide-react';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  cases: RecoveryCase[];
  partition: DatasetPartition;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  cases,
  partition
}) => {
  if (!isOpen) return null;

  const handleExportCSV = () => {
    exportCasesToCSV(cases, `vasuli_manifest_${partition}_${Date.now()}.csv`);
    onClose();
  };

  const handleExportJSON = () => {
    exportCasesToJSON(cases, `vasuli_audit_ledger_${partition}_${Date.now()}.json`);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-surface" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-group">
            <div className="modal-title-icon">
              <ShieldCheck size={18} />
            </div>
            <div>
              <h3 className="modal-title">Export Audit Manifest</h3>
              <div className="modal-subtitle">Operational governance &amp; recovery data</div>
            </div>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close export modal"
          >
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <p className="modal-description">
            Generate and download raw transaction traces, machine learning scores,
            LLM diagnostic rationales, and governance decisions for technical audit and offline analysis.
          </p>

          <div className="modal-scope-card">
            <div className="modal-scope-header">
              <span className="modal-scope-label">TARGET EXPORT SCOPE</span>
              <span className="modal-scope-badge">{partition.toUpperCase()} PARTITION</span>
            </div>
            <div className="modal-scope-count">
              <span className="count-number">{cases.length}</span>
              <span className="count-label">Verified Records</span>
            </div>
            <div className="modal-scope-details">
              Includes full Stage 1–5 decision chains, ground-truth outcomes, and promise-to-pay state tracking.
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn-modal-cancel" onClick={onClose}>
            Cancel
          </button>
          <div className="modal-actions-group">
            <button type="button" className="btn-modal-secondary" onClick={handleExportCSV}>
              <FileSpreadsheet size={15} />
              <span>Export CSV</span>
            </button>
            <button type="button" className="btn-modal-primary" onClick={handleExportJSON}>
              <FileJson size={15} />
              <span>Export JSON</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
