import React, { useState } from 'react';
import { getRiskGaugeWidth } from '../utils/calculations';
import RebalancerDropdown from './RebalancerDropdown';

/* ── Compact currency formatter ── */
function fmt(v) {
  const abs = Math.abs(v);
  if (abs >= 1e9)  return `$${(v / 1e9).toFixed(2)}B`;
  if (abs >= 1e7)  return `$${(v / 1e7).toFixed(2)}Cr`;
  if (abs >= 1e5)  return `$${(v / 1e5).toFixed(2)}L`;
  if (abs >= 1e3)  return `$${(v / 1e3).toFixed(1)}K`;
  return `$${Math.round(v).toLocaleString('en-IN')}`;
}

function RiskGauge({ level, darkMode }) {
  const pct = getRiskGaugeWidth(level);
  return (
    <div style={{ marginTop: 6 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 8, color: '#94a3b8', marginBottom: 3 }}>
        <span>Low</span><span>High</span>
      </div>
      <div style={{ height: 5, borderRadius: 3, background: darkMode ? '#334155' : '#e2e8f0', overflow: 'hidden' }}>
        <div style={{ height: '100%', borderRadius: 3, width: `${pct}%`, transition: 'width 0.7s',
          background: pct < 35 ? '#10b981' : pct < 65 ? '#f59e0b' : '#ef4444' }} />
      </div>
    </div>
  );
}

export default function KPICards({ metrics, darkMode, rebalancer, hasAnalysisRun }) {
  if (!metrics) return null;
  const { investment_amount, portfolioValue, totalPctChange, expectedDailyReturn, risk_level, duration } = metrics;

  const bg  = darkMode ? '#1e293b' : '#ffffff';
  const bdr = darkMode ? '#334155' : '#e2e8f0';
  const lbl = darkMode ? '#64748b' : '#94a3b8';
  const val = darkMode ? '#f1f5f9' : '#1e293b';
  const sub = darkMode ? '#475569' : '#94a3b8';

  const pctStr   = totalPctChange >= 0 ? `+${totalPctChange.toFixed(1)}%` : `${totalPctChange.toFixed(1)}%`;
  const dailyStr = expectedDailyReturn >= 0
    ? `+${(expectedDailyReturn * 100).toFixed(2)}%`
    : `${(expectedDailyReturn * 100).toFixed(2)}%`;
  const isUp = totalPctChange >= 0;
  const [showReb, setShowReb] = useState(false);

  const card = (children, extra = {}) => ({
    background: bg, border: `1px solid ${bdr}`, borderRadius: 8,
    padding: '10px 14px', overflow: 'hidden', position: 'relative', ...extra,
  });

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 10, marginBottom: 12 }}>

      {/* Investment */}
      <div style={card()}>
        <div style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: lbl, marginBottom: 4 }}>Total Investment</div>
        <div style={{ fontSize: 20, fontWeight: 800, color: val, lineHeight: 1 }}>{fmt(investment_amount)}</div>
      </div>

      {/* Portfolio Value + rebalancer hover */}
      <div style={card({ overflow: 'visible' })}
        onMouseEnter={() => setShowReb(true)} onMouseLeave={() => setShowReb(false)}>
        <div style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: lbl, marginBottom: 4 }}>Portfolio Value</div>
        <div style={{ fontSize: 20, fontWeight: 800, color: val, lineHeight: 1 }}>{fmt(Math.round(portfolioValue))}</div>
        <div style={{ fontSize: 11, fontWeight: 700, marginTop: 3, color: isUp ? '#10b981' : '#ef4444' }}>
          {isUp ? '↑' : '↓'} {pctStr}
        </div>
        {hasAnalysisRun && rebalancer && !showReb && (
          <div style={{ position: 'absolute', bottom: 5, right: 8, fontSize: 8, color: '#60a5fa', opacity: 0.7 }}>⚖️ hover</div>
        )}
        {showReb && hasAnalysisRun && rebalancer && <RebalancerDropdown rebalancer={rebalancer} darkMode={darkMode} />}
      </div>

      {/* Expected Return */}
      <div style={card()}>
        <div style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: lbl, marginBottom: 4 }}>Exp. Return (Daily)</div>
        <div style={{ fontSize: 20, fontWeight: 800, lineHeight: 1, color: expectedDailyReturn >= 0 ? '#10b981' : '#ef4444' }}>{dailyStr}</div>
        <div style={{ display: 'flex', gap: 3, marginTop: 6 }}>
          {[...Array(5)].map((_, i) => (
            <div key={i} style={{ flex: 1, height: 3, borderRadius: 2,
              background: i < 3 ? (expectedDailyReturn >= 0 ? '#10b981' : '#ef4444') : (darkMode ? '#334155' : '#e2e8f0') }} />
          ))}
        </div>
      </div>

      {/* Risk Level */}
      <div style={card()}>
        <div style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: lbl, marginBottom: 4 }}>Risk Level</div>
        <div style={{ fontSize: 20, fontWeight: 800, color: val, lineHeight: 1, textTransform: 'capitalize' }}>{risk_level}</div>
        <RiskGauge level={risk_level} darkMode={darkMode} />
      </div>

      {/* Duration */}
      <div style={card()}>
        <div style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: lbl, marginBottom: 4 }}>Duration</div>
        <div style={{ fontSize: 20, fontWeight: 800, color: val, lineHeight: 1, textTransform: 'uppercase' }}>{duration}</div>
        <div style={{ fontSize: 9, color: sub, marginTop: 4 }}>Horizon</div>
        <div style={{ fontSize: 9, fontWeight: 700, color: '#3b82f6', marginTop: 1 }}>● Active Strategy</div>
      </div>

    </div>
  );
}
