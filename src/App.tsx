import React, { useState, useMemo, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import datasetRaw from './data/dataset.json';
import { RecoveryCase, DatasetPartition, DeclineReasonCode } from './types/recovery';
import { computePartitionMetrics, filterByPartition } from './utils/metrics';

import { Header } from './components/Header';
import { LandingPage } from './components/LandingPage';
import { MethodologyView } from './components/MethodologyView';
import { BatchSummaryBar } from './components/BatchSummaryBar';
import { HeroMetrics } from './components/HeroMetrics';
import { ModelPerformancePanel } from './components/ModelPerformancePanel';
import { TaxonomyBreakdown } from './components/TaxonomyBreakdown';
import { LedgerTable } from './components/LedgerTable';
import { ExceptionTable } from './components/ExceptionTable';
import { CaseDetailRoute } from './components/CaseDetailRoute';
import { LiveTestDemoView } from './components/LiveTestDemoView';
import { ExportModal } from './components/ExportModal';
import { NotFoundView } from './components/NotFoundView';

const allDatasetCases = datasetRaw as RecoveryCase[];

// Helper to scroll to top on route change
const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);

  return null;
};

// 1. Batch Overview Screen
interface BatchOverviewProps {
  partition: DatasetPartition;
  setPartition: (p: DatasetPartition) => void;
  activeCases: RecoveryCase[];
  selectedDeclineCode: DeclineReasonCode | 'ALL';
  setSelectedDeclineCode: (code: DeclineReasonCode | 'ALL') => void;
  metrics: ReturnType<typeof computePartitionMetrics>;
  onSelectCase: (c: RecoveryCase) => void;
}

const BatchOverviewScreen: React.FC<BatchOverviewProps> = ({
  partition,
  setPartition,
  activeCases,
  selectedDeclineCode,
  setSelectedDeclineCode,
  metrics,
  onSelectCase
}) => {
  useEffect(() => {
    document.title = 'Vasuli — Batch Recovery Overview';
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Elevated Page Header */}
      <div className="page-elevation-header">
        <div className="page-elevation-left">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="status-pill status-recovered">LIVE OPERATIONS</span>
            <span className="mono" style={{ fontSize: '11px', color: 'var(--ink-muted)' }}>
              RECOVERY VELOCITY ACTIVE
            </span>
          </div>
          <h1 className="page-elevation-title">Batch Recovery Overview</h1>
          <p className="page-elevation-desc">
            Autonomous triage ledger and policy-governed intervention manifest across active recurring subscriptions.
          </p>
        </div>
      </div>

      <BatchSummaryBar
        partition={partition}
        onSelectPartition={p => {
          setPartition(p);
          setSelectedDeclineCode('ALL');
        }}
        totalCases={activeCases.length}
      />

      {/* Model Performance panel shown strictly on Holdout partition */}
      {partition === 'holdout' && <ModelPerformancePanel />}

      <HeroMetrics metrics={metrics} />

      <TaxonomyBreakdown
        cases={activeCases}
        selectedDeclineCode={selectedDeclineCode}
        onSelectDeclineCode={setSelectedDeclineCode}
      />

      <LedgerTable
        cases={activeCases}
        onSelectCase={onSelectCase}
        selectedDeclineCode={selectedDeclineCode}
      />
    </div>
  );
};

// 2. Exception Audit Screen
interface ExceptionsScreenProps {
  partition: DatasetPartition;
  setPartition: (p: DatasetPartition) => void;
  activeCases: RecoveryCase[];
  onSelectCase: (c: RecoveryCase) => void;
  exceptionCount: number;
}

const ExceptionsScreen: React.FC<ExceptionsScreenProps> = ({
  partition,
  setPartition,
  activeCases,
  onSelectCase,
  exceptionCount
}) => {
  useEffect(() => {
    document.title = 'Vasuli — Exception Audit Report';
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Elevated Page Header */}
      <div className="page-elevation-header">
        <div className="page-elevation-left">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="status-pill status-missed">FORENSIC AUDIT</span>
            <span className="status-pill status-override" id="exceptions-header-badge">
              {exceptionCount} Audit Discrepancies on {partition === 'holdout' ? 'Holdout' : partition.toUpperCase()} | Zero Hidden Failures
            </span>
          </div>
          <h1 className="page-elevation-title">Exception Audit &amp; Discrepancy Forensic Report</h1>
          <p className="page-elevation-desc">
            &ldquo;Every case where our own agent disagreed with ground truth — surfaced, not hidden.&rdquo;
            Examines diagnostic divergence between ML predictions, Gemini LLM reasoning, and historical benchmarks.
          </p>
        </div>
      </div>

      <BatchSummaryBar
        partition={partition}
        onSelectPartition={setPartition}
        totalCases={activeCases.length}
      />
      <ExceptionTable
        cases={activeCases}
        partition={partition}
        onSelectCase={onSelectCase}
      />
    </div>
  );
};

// 3. Live Demo Screen
const LiveDemoScreen: React.FC = () => {
  useEffect(() => {
    document.title = 'Vasuli — Live Test-Mode Demo';
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="page-elevation-header">
        <div className="page-elevation-left">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="status-pill status-override">GATEWAY REPLAY</span>
            <span className="mono" style={{ fontSize: '11px', color: 'var(--ink-muted)' }}>
              API BASE: https://api.razorpay.com/v1
            </span>
          </div>
          <h1 className="page-elevation-title">Razorpay Test-Mode Gateway &amp; Live Replay</h1>
          <p className="page-elevation-desc">
            Interactive test harness executing genuine request/response flows against Razorpay Test-Mode APIs.
          </p>
        </div>
      </div>
      <LiveTestDemoView />
    </div>
  );
};

// 4. Methodology Screen
const MethodologyScreen: React.FC = () => {
  return <MethodologyView />;
};

// 5. 404 Screen
const NotFoundScreen: React.FC = () => {
  useEffect(() => {
    document.title = 'Vasuli — Page Not Found';
  }, []);

  return <NotFoundView />;
};

// Main App Router Inner Component
const AppContent: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // Partition state (all 350, train 250, holdout 100)
  const [partition, setPartition] = useState<DatasetPartition>('holdout');
  
  // Filters
  const [selectedDeclineCode, setSelectedDeclineCode] = useState<DeclineReasonCode | 'ALL'>('ALL');
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const isLandingPage = location.pathname === '/';

  // Initial lightweight load simulation for polished UX
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 120);
    return () => clearTimeout(timer);
  }, []);

  // Active cases filtered by partition
  const activePartitionCases = useMemo(() => {
    return filterByPartition(allDatasetCases, partition);
  }, [partition]);

  // Live computed metrics for current partition
  const metrics = useMemo(() => {
    return computePartitionMetrics(activePartitionCases);
  }, [activePartitionCases]);

  const handleSelectCase = (c: RecoveryCase) => {
    navigate(`/cases/${c.record_id}`);
  };

  return (
    <div className="app-container">
      <ScrollToTop />

      <Header
        exceptionCount={metrics.exceptionCount}
        partition={partition}
        onOpenExport={() => setIsExportOpen(true)}
      />

      <main className={`main-surface ${isLandingPage ? 'landing-main-surface' : ''}`}>
        {isLoading ? (
          <div className="skeleton-loading-container">
            <div className="skeleton-bar skeleton-shimmer" style={{ height: '42px', width: '100%', marginBottom: '16px' }} />
            <div className="skeleton-grid-4">
              <div className="skeleton-card skeleton-shimmer" />
              <div className="skeleton-card skeleton-shimmer" />
              <div className="skeleton-card skeleton-shimmer" />
              <div className="skeleton-card skeleton-shimmer" />
            </div>
            <div className="skeleton-bar skeleton-shimmer" style={{ height: '240px', width: '100%', marginTop: '16px' }} />
          </div>
        ) : (
          <div key={location.pathname} className="route-transition">
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route
                path="/batch"
                element={
                  <BatchOverviewScreen
                    partition={partition}
                    setPartition={setPartition}
                    activeCases={activePartitionCases}
                    selectedDeclineCode={selectedDeclineCode}
                    setSelectedDeclineCode={setSelectedDeclineCode}
                    metrics={metrics}
                    onSelectCase={handleSelectCase}
                  />
                }
              />
              <Route
                path="/exceptions"
                element={
                  <ExceptionsScreen
                    partition={partition}
                    setPartition={setPartition}
                    activeCases={activePartitionCases}
                    onSelectCase={handleSelectCase}
                    exceptionCount={metrics.exceptionCount}
                  />
                }
              />
              <Route path="/demo" element={<LiveDemoScreen />} />
              <Route path="/methodology" element={<MethodologyScreen />} />
              <Route
                path="/cases/:caseId"
                element={<CaseDetailRoute cases={allDatasetCases} />}
              />
              <Route path="*" element={<NotFoundScreen />} />
            </Routes>
          </div>
        )}
      </main>

      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        cases={activePartitionCases}
        partition={partition}
      />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
};

export default App;
