import React from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { DatasetPartition } from '../types/recovery';

interface HeaderProps {
  exceptionCount: number;
  partition: DatasetPartition;
  onOpenExport: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  exceptionCount,
  partition,
  onOpenExport
}) => {
  const location = useLocation();
  const isLandingPage = location.pathname === '/';
  const isHoldout = partition === 'holdout';

  // 1. Landing Page Minimal Navigation
  if (isLandingPage) {
    return (
      <header className="landing-nav-header">
        <div className="landing-nav-inner">
          <Link to="/" className="landing-brand">
            <div className="brand-logo">V</div>
            <div className="landing-brand-text">
              <span className="brand-name">Vasuli</span>
              <span className="landing-tagline">Autonomous Recovery</span>
            </div>
          </Link>

          <nav className="landing-nav-links">
            <Link to="/methodology" className="landing-nav-link">
              Methodology &amp; Architecture
            </Link>

            <Link to="/batch" className="landing-enter-btn">
              <span>Enter Control Room</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </Link>
          </nav>
        </div>
      </header>
    );
  }

  // 2. Control Room Two-Tier Enterprise Navigation
  return (
    <header className="control-room-header">
      {/* Contextual Top Banner (Reference Mode vs Live Predictions) */}
      <div className={`reference-banner ${isHoldout ? 'live-banner' : ''}`}>
        <span className="reference-banner-tag">
          {isHoldout ? 'LIVE AGENT PREDICTIONS' : 'REFERENCE MODE'}
        </span>
        <span>
          {isHoldout
            ? 'Live Agent Pipeline — Stage 1 (Risk Detector) + Stage 2 (Root-Cause Diagnoser) + Stage 3 (Governance Gate) evaluated on unseen Holdout batch.'
            : 'Reference Mode — Ground-truth benchmarks logged for baseline comparison (In-sample training leakage prevented).'}
        </span>
      </div>

      {/* Tier 1: Brand & Global Utilities */}
      <div className="app-header-tier-1">
        <div className="tier-1-left">
          <Link to="/batch" className="header-brand" style={{ textDecoration: 'none', color: 'inherit' }}>
            <div className="brand-logo">V</div>
            <div>
              <h1 className="brand-name">Vasuli Recovery Operations</h1>
              <div className="brand-subtitle">Autonomous Subscription Recovery Control Room</div>
            </div>
          </Link>
        </div>

        <div className="tier-1-right">
          <Link to="/" className="tier-1-home-link" title="Return to public landing page">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
            <span>Public Front Door</span>
          </Link>

          <span className="env-badge live-dot">Razorpay Test Mode</span>

          <button
            type="button"
            className="export-btn"
            onClick={onOpenExport}
            title="Export verified audit records (CSV / JSON)"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span>Export Manifest</span>
          </button>
        </div>
      </div>

      {/* Tier 2: Persistent Navigation Route Tabs */}
      <div className="app-header-tier-2">
        <nav className="header-nav">
          <NavLink
            to="/batch"
            className={({ isActive }) => `nav-tab ${isActive ? 'active' : ''}`}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="7" height="7" />
              <rect x="14" y="3" width="7" height="7" />
              <rect x="14" y="14" width="7" height="7" />
              <rect x="3" y="14" width="7" height="7" />
            </svg>
            <span>Batch Overview</span>
          </NavLink>

          <NavLink
            to="/exceptions"
            className={({ isActive }) => `nav-tab ${isActive ? 'active' : ''}`}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
            <span>Exception Audit</span>
            <span className="nav-tab-badge" id="nav-exception-badge">{exceptionCount}</span>
          </NavLink>

          <NavLink
            to="/demo"
            className={({ isActive }) => `nav-tab ${isActive ? 'active' : ''}`}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
            </svg>
            <span>Live Test Demo</span>
          </NavLink>

          <NavLink
            to="/methodology"
            className={({ isActive }) => `nav-tab ${isActive ? 'active' : ''}`}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
              <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
            </svg>
            <span>Methodology &amp; Post-Mortems</span>
          </NavLink>
        </nav>
      </div>
    </header>
  );
};

export default Header;
