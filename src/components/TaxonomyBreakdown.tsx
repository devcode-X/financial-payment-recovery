import React, { useMemo, useState } from 'react';
import { RecoveryCase, DeclineReasonCode } from '../types/recovery';
import { DECLINE_TAXONOMY } from '../data/taxonomy';
import { formatINR } from '../utils/metrics';

interface TaxonomyBreakdownProps {
  cases: RecoveryCase[];
  selectedDeclineCode: DeclineReasonCode | 'ALL';
  onSelectDeclineCode: (code: DeclineReasonCode | 'ALL') => void;
}

// 6 Non-Colliding Jewel Tones ("Colors that Fly")
const CATEGORY_COLORS: Record<string, string> = {
  technical: '#0284C7',  // Electric Sky Blue
  funds: '#0D9488',      // Vibrant Teal
  instrument: '#F97316', // Vivid Coral Orange
  mandate: '#8B5CF6',    // Bright Lilac / Violet
  risk: '#BE185D',       // Vibrant Magenta Rose
  unknown: '#4F46E5'     // Electric Periwinkle (Generic LLM)
};

export const TaxonomyBreakdown: React.FC<TaxonomyBreakdownProps> = ({
  cases,
  selectedDeclineCode,
  onSelectDeclineCode
}) => {
  const [hoveredCode, setHoveredCode] = useState<DeclineReasonCode | null>(null);

  // Compute distribution and monetary impact
  const { distribution, totalCases, totalAmount } = useMemo(() => {
    const total = cases.length;
    if (total === 0) return { distribution: [], totalCases: 0, totalAmount: 0 };

    const counts: Record<string, { count: number; amount: number }> = {};
    let sumAmount = 0;

    cases.forEach(c => {
      if (!counts[c.decline_reason_code]) {
        counts[c.decline_reason_code] = { count: 0, amount: 0 };
      }
      counts[c.decline_reason_code].count += 1;
      counts[c.decline_reason_code].amount += c.subscription_amount_inr;
      sumAmount += c.subscription_amount_inr;
    });

    const dist = Object.entries(counts)
      .map(([code, data]) => ({
        code: code as DeclineReasonCode,
        count: data.count,
        amount: data.amount,
        percentage: (data.count / total) * 100
      }))
      .sort((a, b) => b.count - a.count);

    return { distribution: dist, totalCases: total, totalAmount: sumAmount };
  }, [cases]);

  const maxCount = distribution.length > 0 ? Math.max(...distribution.map(d => d.count)) : 1;

  // Donut chart calculations
  const donutSegments = useMemo(() => {
    let accumulatedAngle = 0;
    return distribution.map(item => {
      const angle = (item.count / totalCases) * 360;
      const startAngle = accumulatedAngle;
      accumulatedAngle += angle;
      const meta = DECLINE_TAXONOMY[item.code];
      const color = CATEGORY_COLORS[meta?.category || 'unknown'] || '#64748B';
      return {
        ...item,
        startAngle,
        angle,
        color
      };
    });
  }, [distribution, totalCases]);

  return (
    <div className="taxonomy-panel">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
        <div>
          <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--ink-primary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Decline Reason Breakdown & Monetary Exposure ({formatINR(totalAmount)})
          </span>
          <span className="mono" style={{ fontSize: '11px', color: 'var(--ink-muted)', display: 'block', marginTop: '2px' }}>
            Click any segment or bar below to filter the transaction audit ledger in real time
          </span>
        </div>
        {selectedDeclineCode !== 'ALL' && (
          <button
            type="button"
            className="drill-btn"
            style={{ backgroundColor: 'var(--accent-light)', borderColor: 'var(--accent-border)', color: 'var(--accent-primary)' }}
            onClick={() => onSelectDeclineCode('ALL')}
          >
            Clear Filter &times; ({selectedDeclineCode})
          </button>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: '24px', alignItems: 'center' }}>
        {/* Left: Donut Chart Visualization */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
          <svg width="170" height="170" viewBox="0 0 180 180" style={{ transform: 'rotate(-90deg)' }}>
            <circle cx="90" cy="90" r="68" fill="transparent" stroke="#F1F5F9" strokeWidth="24" />
            {donutSegments.map((seg) => {
              const circumference = 2 * Math.PI * 68;
              const strokeDasharray = `${(seg.angle / 360) * circumference} ${circumference}`;
              const strokeDashoffset = -((seg.startAngle / 360) * circumference);
              const isSelected = selectedDeclineCode === seg.code;
              const isHovered = hoveredCode === seg.code;

              return (
                <circle
                  key={seg.code}
                  cx="90"
                  cy="90"
                  r="68"
                  fill="transparent"
                  stroke={seg.color}
                  strokeWidth={isSelected || isHovered ? '28' : '22'}
                  strokeDasharray={strokeDasharray}
                  strokeDashoffset={strokeDashoffset}
                  style={{
                    cursor: 'pointer',
                    transition: 'stroke-width 0.2s ease, opacity 0.2s ease',
                    opacity: selectedDeclineCode !== 'ALL' && !isSelected ? 0.35 : 1
                  }}
                  onMouseEnter={() => setHoveredCode(seg.code)}
                  onMouseLeave={() => setHoveredCode(null)}
                  onClick={() => onSelectDeclineCode(selectedDeclineCode === seg.code ? 'ALL' : seg.code)}
                />
              );
            })}
          </svg>

          {/* Donut Center Metric */}
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              textAlign: 'center',
              pointerEvents: 'none'
            }}
          >
            <div className="mono" style={{ fontSize: '18px', fontWeight: 700, color: 'var(--ink-primary)' }}>
              {selectedDeclineCode === 'ALL' ? totalCases : distribution.find(d => d.code === selectedDeclineCode)?.count || 0}
            </div>
            <div className="mono" style={{ fontSize: '9.5px', color: 'var(--ink-muted)', textTransform: 'uppercase' }}>
              {selectedDeclineCode === 'ALL' ? 'Total Failures' : 'Filtered'}
            </div>
          </div>
        </div>

        {/* Right: Kinetic Multi-Color Bar Chart */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {distribution.map(item => {
            const meta = DECLINE_TAXONOMY[item.code];
            const isSelected = selectedDeclineCode === item.code;
            const isHovered = hoveredCode === item.code;
            const color = CATEGORY_COLORS[meta?.category || 'unknown'] || '#64748B';
            const barWidthPercent = Math.max((item.count / maxCount) * 100, 4);

            return (
              <div
                key={item.code}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '170px 1fr 120px',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '4px 8px',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  backgroundColor: isSelected ? 'var(--accent-light)' : isHovered ? '#F8F9FC' : 'transparent',
                  border: `1px solid ${isSelected ? 'var(--accent-border)' : 'transparent'}`,
                  transition: 'background-color 0.15s ease, border-color 0.15s ease'
                }}
                onMouseEnter={() => setHoveredCode(item.code)}
                onMouseLeave={() => setHoveredCode(null)}
                onClick={() => onSelectDeclineCode(isSelected ? 'ALL' : item.code)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: color, flexShrink: 0 }} />
                  <span className="mono" style={{ fontSize: '11px', fontWeight: isSelected ? 700 : 600, color: isSelected ? 'var(--accent-primary)' : 'var(--ink-primary)' }}>
                    {item.code}
                  </span>
                </div>

                {/* Progress Bar with Vivid Jewel Tones */}
                <div style={{ width: '100%', height: '12px', backgroundColor: '#F1F5F9', borderRadius: '3px', overflow: 'hidden', position: 'relative' }}>
                  <div
                    style={{
                      height: '100%',
                      width: `${barWidthPercent}%`,
                      backgroundColor: color,
                      borderRadius: '3px',
                      opacity: isSelected || isHovered ? 1 : 0.85,
                      transition: 'width 0.4s cubic-bezier(0.4, 0, 0.2, 1)'
                    }}
                  />
                </div>

                {/* Metric Count & Amount */}
                <div className="mono" style={{ textAlign: 'right', fontSize: '11px', color: 'var(--ink-secondary)' }}>
                  <span style={{ fontWeight: 700, color: 'var(--ink-primary)' }}>{item.count}</span> ({item.percentage.toFixed(0)}%)
                  <span style={{ color: 'var(--ink-muted)', marginLeft: '6px', fontSize: '10px' }}>
                    {formatINR(item.amount)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
