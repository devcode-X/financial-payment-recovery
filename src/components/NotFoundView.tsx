import React from 'react';
import { Link, useNavigate } from 'react-router-dom';

interface NotFoundViewProps {
  title?: string;
  message?: string;
  invalidId?: string;
}

export const NotFoundView: React.FC<NotFoundViewProps> = ({
  title = 'Page Not Found (404)',
  message = 'The requested recovery route or audit resource could not be found.',
  invalidId
}) => {
  const navigate = useNavigate();

  return (
    <div className="not-found-container">
      <div className="not-found-card">
        <div className="not-found-icon">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </div>

        <h2 className="not-found-title">{title}</h2>
        {invalidId && (
          <div className="mono" style={{ fontSize: '13px', color: 'var(--status-missed)', backgroundColor: 'var(--status-missed-bg)', padding: '4px 10px', borderRadius: '4px', border: '1px solid var(--status-missed-border)' }}>
            Record ID: {invalidId}
          </div>
        )}

        <p className="not-found-desc">{message}</p>

        <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
          <button
            type="button"
            className="drill-btn"
            style={{ padding: '8px 16px', fontSize: '13px' }}
            onClick={() => navigate(-1)}
          >
            &larr; Go Back
          </button>
          <Link
            to="/batch"
            className="export-btn"
            style={{ textDecoration: 'none', padding: '8px 16px', fontSize: '13px', backgroundColor: 'var(--accent-primary)', color: '#FFFFFF', borderColor: 'var(--accent-primary)' }}
          >
            Batch Overview
          </Link>
          <Link
            to="/exceptions"
            className="export-btn"
            style={{ textDecoration: 'none', padding: '8px 16px', fontSize: '13px' }}
          >
            Exception List
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFoundView;
