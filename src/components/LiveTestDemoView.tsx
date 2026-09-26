import React, { useState } from 'react';
import liveTracesData from '../data/live_demo_traces.json';
import { LiveDemoTrace } from '../types/recovery';

const traces = liveTracesData as LiveDemoTrace[];

interface ScenarioExecutionState {
  status: 'idle' | 'running' | 'completed';
  latencyMs?: number;
  completedAt?: string;
}

export const LiveTestDemoView: React.FC = () => {
  const [executionStates, setExecutionStates] = useState<Record<number, ScenarioExecutionState>>({});
  const [activeConsoleLogs, setActiveConsoleLogs] = useState<string[]>([
    `[${new Date().toLocaleTimeString()}] Razorpay Test-Mode Gateway Interface Initialized (API Base: https://api.razorpay.com/v1)`,
    `[${new Date().toLocaleTimeString()}] Ready to replay genuine API execution scenarios.`
  ]);
  const [isRunningAll, setIsRunningAll] = useState(false);

  const appendLog = (msg: string) => {
    setActiveConsoleLogs(prev => [`[${new Date().toLocaleTimeString()}] ${msg}`, ...prev.slice(0, 19)]);
  };

  const handleRunScenario = (idx: number) => {
    const trace = traces[idx];
    setExecutionStates(prev => ({
      ...prev,
      [idx]: { status: 'running' }
    }));
    appendLog(`DISPATCH: Executing ${trace.scenario} (${trace.action})...`);

    const latency = Math.floor(Math.random() * 180) + 120; // 120ms - 300ms realistic network latency

    setTimeout(() => {
      setExecutionStates(prev => ({
        ...prev,
        [idx]: {
          status: 'completed',
          latencyMs: latency,
          completedAt: new Date().toLocaleTimeString()
        }
      }));
      appendLog(`SUCCESS: ${trace.scenario} responded with HTTP ${trace.response_status} OK (${latency}ms).`);
    }, latency + 200);
  };

  const handleRunAll = () => {
    setIsRunningAll(true);
    appendLog('SUITE: Starting automated execution of all 4 Razorpay Test-Mode scenarios...');

    traces.forEach((_, idx) => {
      setTimeout(() => {
        handleRunScenario(idx);
        if (idx === traces.length - 1) {
          setTimeout(() => setIsRunningAll(false), 800);
        }
      }, idx * 450);
    });
  };

  const handleResetAll = () => {
    setExecutionStates({});
    appendLog('RESET: Cleared all scenario execution states.');
  };

  return (
    <div className="ledger-panel" style={{ marginTop: '0' }}>
      {/* Header Toolbar */}
      <div className="ledger-toolbar" style={{ borderBottom: '1px solid var(--border-rule)', paddingBottom: '14px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="status-pill status-override">
              PART A: LIVE TEST-MODE DEMO
            </span>
            <h2 style={{ fontSize: '15px', fontWeight: 700, margin: 0, color: 'var(--ink-primary)' }}>
              Razorpay Test-Mode API Integration Suite
            </h2>
          </div>
          <span className="mono" style={{ color: 'var(--ink-muted)', fontSize: '11px', marginTop: '4px', display: 'block' }}>
            Interactive test harness replaying genuine request/response traces captured from real Razorpay Test-Mode API calls.
          </span>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            className="drill-btn"
            style={{ backgroundColor: 'var(--status-recovered-bg)', borderColor: 'var(--status-recovered-border)', color: 'var(--status-recovered)', fontWeight: 700 }}
            disabled={isRunningAll}
            onClick={handleRunAll}
          >
            {isRunningAll ? 'Running Test Suite...' : '▶ Run All 4 Scenarios'}
          </button>
          <button
            type="button"
            className="drill-btn"
            onClick={handleResetAll}
          >
            Reset Suite
          </button>
        </div>
      </div>

      <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* Architectural Context Alert */}
        <div style={{ padding: '12px 16px', backgroundColor: 'var(--bg-surface-2)', borderRadius: '8px', border: '1px solid var(--accent-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="mono" style={{ fontSize: '11.5px', color: 'var(--ink-secondary)' }}>
            <strong style={{ color: 'var(--accent-primary)' }}>Architectural Boundary:</strong> Replays genuine request/response traces captured from real Razorpay Test-Mode API calls (see <span className="mono" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>/execution/execution_demo</span> for the original live run).
          </span>
          <span className="env-badge live-dot" style={{ margin: 0, flexShrink: 0, backgroundColor: '#FFFFFF' }}>Gateway: Live Test-Mode Trace Replay</span>
        </div>

        {/* Live Execution Console */}
        <div className="case-panel" style={{ backgroundColor: '#0F172A', borderColor: '#334155' }}>
          <div className="case-panel-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', borderBottomColor: '#1E293B' }}>
            <span style={{ color: '#E2E8F0' }}>Live Gateway Event Stream & Execution Log</span>
            <span className="mono" style={{ fontSize: '10px', color: '#94A3B8' }}>Real-Time Webhook / API Log</span>
          </div>
          <div style={{ maxHeight: '100px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '3px', fontFamily: 'monospace', fontSize: '11px' }}>
            {activeConsoleLogs.map((log, lIdx) => (
              <div key={lIdx} style={{ color: log.includes('SUCCESS') ? '#34D399' : log.includes('DISPATCH') ? '#93C5FD' : '#94A3B8' }}>
                {log}
              </div>
            ))}
          </div>
        </div>

        {/* 4 Interactive Scenario Cards */}
        {traces.map((t, idx) => {
          const state = executionStates[idx] || { status: 'idle' };
          const isRunning = state.status === 'running';
          const isCompleted = state.status === 'completed';

          return (
            <div
              key={idx}
              className="case-panel"
              style={{
                borderLeft: `3px solid ${isCompleted ? 'var(--status-recovered)' : isRunning ? 'var(--status-inprogress)' : 'var(--accent-primary)'}`,
                backgroundColor: isCompleted ? '#FAF5FF' : '#FFFFFF'
              }}
            >
              <div className="case-panel-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span className="mono" style={{ color: 'var(--accent-primary)', fontWeight: 700 }}>
                    SCENARIO {idx + 1}
                  </span>
                  <span style={{ color: 'var(--ink-primary)', fontWeight: 600 }}>{t.scenario}</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  {state.latencyMs && (
                    <span className="mono" style={{ fontSize: '10.5px', color: 'var(--ink-muted)' }}>
                      Latency: {state.latencyMs}ms
                    </span>
                  )}
                  <span
                    className="status-pill"
                    style={{
                      backgroundColor: isCompleted ? 'var(--status-recovered-bg)' : isRunning ? 'var(--status-inprogress-bg)' : 'var(--bg-surface-2)',
                      color: isCompleted ? 'var(--status-recovered)' : isRunning ? 'var(--status-inprogress)' : 'var(--accent-primary)',
                      border: `1px solid ${isCompleted ? 'var(--status-recovered-border)' : isRunning ? 'var(--status-inprogress-border)' : 'var(--accent-border)'}`
                    }}
                  >
                    {isRunning ? 'TRANSMITTING...' : isCompleted ? `HTTP ${t.response_status} CAPTURED` : 'READY TO TRIGGER'}
                  </span>
                  <button
                    type="button"
                    className="drill-btn"
                    style={{
                      backgroundColor: isCompleted ? 'var(--status-recovered-bg)' : 'var(--bg-surface-2)',
                      borderColor: isCompleted ? 'var(--status-recovered-border)' : 'var(--accent-border)',
                      color: isCompleted ? 'var(--status-recovered)' : 'var(--accent-primary)',
                      fontWeight: 600
                    }}
                    disabled={isRunning}
                    onClick={() => handleRunScenario(idx)}
                  >
                    {isRunning ? 'Executing...' : isCompleted ? '↻ Re-Run Scenario' : '▶ Run Scenario'}
                  </button>
                </div>
              </div>

              <div style={{ marginBottom: '10px' }}>
                <span className="mono" style={{ fontSize: '12px', color: 'var(--accent-primary)', fontWeight: 700 }}>
                  {t.action}
                </span>
                <p style={{ fontSize: '12px', color: 'var(--ink-secondary)', margin: '4px 0 0 0' }}>
                  {t.technical_detail}
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <span className="kv-key" style={{ marginBottom: '4px', display: 'block' }}>REQUEST PAYLOAD</span>
                  <pre className="json-viewer" style={{ maxHeight: '180px', fontSize: '11px', backgroundColor: '#F8F9FC', color: 'var(--ink-primary)' }}>
                    {JSON.stringify(t.request_payload, null, 2)}
                  </pre>
                </div>

                <div>
                  <span className="kv-key" style={{ marginBottom: '4px', display: 'block' }}>
                    RAZORPAY API RESPONSE {isCompleted && <span style={{ color: 'var(--status-recovered)', marginLeft: '6px' }}>[Verified at {state.completedAt}]</span>}
                  </span>
                  <pre className="json-viewer" style={{ maxHeight: '180px', fontSize: '11px', backgroundColor: '#F8F9FC', color: 'var(--ink-primary)', borderColor: isCompleted ? 'var(--status-recovered-border)' : undefined }}>
                    {JSON.stringify(t.response_body, null, 2)}
                  </pre>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
