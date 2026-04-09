import React from 'react';

/* ═══════════════════════════════════════════════════════════════════════════
   RebalancerCard — Full rebalancer panel with drift diagnostics
   ═══════════════════════════════════════════════════════════════════════════ */

const STOCK_COLORS = { AAPL: '#3b82f6', GOOG: '#22c55e', MSFT: '#a855f7', AMZN: '#f59e0b' };

export default function RebalancerCard({ rebalancer, darkMode }) {
  if (!rebalancer) {
    return (
      <div style={{
        background: darkMode ? '#1e293b' : '#ffffff',
        border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}`,
        borderRadius: 10, padding: '14px 16px',
      }}>
        <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#94a3b8', marginBottom: 8 }}>Portfolio Rebalancer</div>
        <div style={{ fontSize: 12, color: darkMode ? '#64748b' : '#94a3b8' }}>No rebalancer data. Run analysis first.</div>
      </div>
    );
  }

  const { status, reason, drift, drift_threshold, drift_diagnostics, risk_level, actions, state_symbols } = rebalancer;
  const noAction = status === 'NO_ACTION';
  const bg     = darkMode ? '#1e293b' : '#ffffff';
  const border = darkMode ? '#334155' : '#e2e8f0';
  const titleC = darkMode ? '#f1f5f9' : '#1e293b';
  const subC   = darkMode ? '#94a3b8' : '#64748b';
  const rowBg  = darkMode ? '#0f172a' : '#f8fafc';
  const threshPct = (drift_threshold || 0) * 100;

  return (
    <div style={{
      background: bg, border: `1px solid ${border}`,
      borderTop: `3px solid ${noAction ? '#f59e0b' : '#ef4444'}`,
      borderRadius: 10, padding: '14px 16px',
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: subC }}>
          ⚖️ Portfolio Rebalancer
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{
            fontSize: 9, fontWeight: 700, padding: '2px 8px', borderRadius: 4,
            background: noAction ? '#fef3c7' : '#fee2e2',
            color: noAction ? '#78350f' : '#7f1d1d',
          }}>
            {status?.replace(/_/g, ' ')}
          </span>
          <span style={{
            fontSize: 9, fontWeight: 600, padding: '2px 8px', borderRadius: 4,
            background: darkMode ? '#334155' : '#f1f5f9', color: subC,
          }}>
            {risk_level?.toUpperCase()} RISK
          </span>
        </div>
      </div>

      {/* Reason */}
      <div style={{
        fontSize: 11, color: subC, lineHeight: 1.5, marginBottom: 10,
        padding: '8px 10px', background: rowBg, borderRadius: 6, border: `1px solid ${border}`,
      }}>
        {reason || 'No rebalancer feedback.'}
      </div>

      {/* ── Natural-language drift explanation ── */}
      {drift_diagnostics && Object.keys(drift_diagnostics).length > 0 && (() => {
        const underweight = Object.entries(drift_diagnostics)
          .filter(([, d]) => (d.drift || 0) < 0 && d.eligible_for_action)
          .map(([s]) => s);
        const overweight = Object.entries(drift_diagnostics)
          .filter(([, d]) => (d.drift || 0) > 0 && d.eligible_for_action)
          .map(([s]) => s);
        const nearThreshold = Object.entries(drift_diagnostics)
          .filter(([, d]) => !d.eligible_for_action && Math.abs(d.abs_drift || 0) > (drift_threshold || 0.08) * 0.6)
          .map(([s]) => s);

        let line = '';
        const parts = [];
        if (underweight.length) parts.push(`${underweight.join(', ')} ${underweight.length > 1 ? 'are' : 'is'} underweight`);
        if (overweight.length)  parts.push(`${overweight.join(', ')} ${overweight.length > 1 ? 'are' : 'is'} overweight`);
        if (parts.length)       line = parts.join(', ') + ' → rebalance recommended';
        else if (nearThreshold.length) line = `${nearThreshold.join(', ')} approaching threshold — monitor closely`;
        else                    line = 'All positions are within drift threshold → disciplined hold';

        const isAction = !!(underweight.length || overweight.length);
        return (
          <div style={{
            fontSize: 10, lineHeight: 1.5, marginBottom: 10,
            padding: '7px 10px', borderRadius: 6,
            background: darkMode
              ? (isAction ? 'rgba(239,68,68,0.08)' : 'rgba(16,185,129,0.08)')
              : (isAction ? '#fef2f2' : '#f0fdf4'),
            border: `1px solid ${darkMode
              ? (isAction ? 'rgba(239,68,68,0.2)' : 'rgba(16,185,129,0.2)')
              : (isAction ? '#fecaca' : '#bbf7d0')}`,
            color: isAction ? '#ef4444' : '#10b981',
            fontWeight: 600,
          }}>
            {isAction ? '⚠️ ' : '✅ '}{line}
          </div>
        );
      })()}

      {/* Drift Diagnostics */}
      {drift_diagnostics && Object.keys(drift_diagnostics).length > 0 && (
        <div style={{ marginBottom: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: subC }}>
              Drift per Symbol
            </span>
            <span style={{ fontSize: 9, color: subC }}>
              Threshold: <strong style={{ color: '#f59e0b' }}>{threshPct.toFixed(1)}%</strong>
            </span>
          </div>

          {Object.entries(drift_diagnostics).map(([sym, d]) => {
            const pct = Math.abs(d.abs_drift || 0) * 100;
            const over = d.eligible_for_action;
            const direction = (d.drift || 0) >= 0 ? '+' : '-';
            return (
              <div key={sym} style={{ marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <div style={{ width: 8, height: 8, borderRadius: 2, background: STOCK_COLORS[sym] || '#6366f1' }} />
                    <span style={{ fontSize: 11, fontWeight: 700, color: titleC }}>{sym}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: over ? '#ef4444' : '#10b981' }}>
                      {direction}{pct.toFixed(2)}%
                    </span>
                    <span style={{
                      fontSize: 8, fontWeight: 700, padding: '1px 6px', borderRadius: 3,
                      background: over ? '#fee2e2' : '#d1fae5',
                      color: over ? '#7f1d1d' : '#065f46',
                    }}>
                      {over ? 'REBALANCE' : 'STABLE'}
                    </span>
                  </div>
                </div>
                {/* Bar with threshold marker */}
                <div style={{ height: 6, borderRadius: 3, background: darkMode ? '#334155' : '#f1f5f9', overflow: 'hidden', position: 'relative' }}>
                  <div style={{ position: 'absolute', left: `${Math.min(threshPct * 4, 100)}%`, top: 0, bottom: 0, width: 2, background: '#f59e0b', zIndex: 2, borderRadius: 1 }} />
                  <div style={{
                    height: '100%', borderRadius: 3,
                    width: `${Math.min(pct * 4, 100)}%`,
                    background: over ? '#ef4444' : STOCK_COLORS[sym] || '#10b981',
                    transition: 'width 0.8s ease',
                  }} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Active symbols in portfolio */}
      {state_symbols && state_symbols.length > 0 && (
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {state_symbols.map(sym => (
            <span key={sym} style={{
              fontSize: 9, fontWeight: 700, padding: '2px 8px', borderRadius: 4,
              background: darkMode ? '#334155' : '#f1f5f9', color: STOCK_COLORS[sym] || subC,
              border: `1px solid ${darkMode ? '#475569' : '#e2e8f0'}`,
            }}>
              {sym}
            </span>
          ))}
          <span style={{ fontSize: 9, color: subC, alignSelf: 'center', marginLeft: 4 }}>in portfolio</span>
        </div>
      )}
    </div>
  );
}
