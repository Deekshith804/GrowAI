import React, { useState } from 'react';

const ACTIONS = [
  { id: 'rebalance',    icon: '⚖️', label: 'Rebalance Portfolio',       desc: 'Align weights to target allocation' },
  { id: 'lock',         icon: '🔒', label: 'Lock Profits',              desc: 'Preserve gains on outperformers' },
  { id: 'redistribute', icon: '🔄', label: 'Redistribute Investment',   desc: 'Reallocate based on latest signals' },
];

export default function RebalancerDropdown({ rebalancer, darkMode }) {
  if (!rebalancer) return null;

  const { status, reason, drift, drift_threshold, drift_diagnostics, risk_level } = rebalancer;
  const noAction = status === 'NO_ACTION';

  const bg     = darkMode ? '#1e293b' : '#ffffff';
  const border = darkMode ? '#334155' : '#e2e8f0';
  const titleC = darkMode ? '#f1f5f9' : '#1e293b';
  const subC   = darkMode ? '#94a3b8' : '#64748b';
  const rowBg  = darkMode ? '#0f172a' : '#f8fafc';

  return (
    <div style={{
      position: 'absolute', top: '100%', left: 0, right: 0,
      marginTop: 6, zIndex: 50,
      background: bg, border: `1px solid ${border}`,
      borderRadius: 14,
      boxShadow: '0 12px 40px rgba(0,0,0,0.18)',
      padding: '16px 18px',
      animation: 'slideDown 0.22s cubic-bezier(0.22,1,0.36,1)',
    }}>
      {/* Status badge */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: titleC }}>Portfolio Rebalancer</div>
        <span style={{
          fontSize: 10, fontWeight: 700, padding: '3px 10px', borderRadius: 6,
          background: noAction ? (darkMode ? '#334155' : '#f1f5f9') : '#d1fae5',
          color: noAction ? subC : '#065f46',
        }}>
          {status?.replace(/_/g, ' ')}
        </span>
      </div>

      {/* Reason */}
      <div style={{ fontSize: 11, color: subC, lineHeight: 1.6, marginBottom: 14, padding: '8px 10px', background: rowBg, borderRadius: 8, border: `1px solid ${border}` }}>
        {reason || 'No rebalancer feedback yet.'}
      </div>

      {/* Drift per symbol */}
      {drift_diagnostics && Object.keys(drift_diagnostics).length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: subC, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
            Drift Diagnostics (threshold: {((drift_threshold || 0) * 100).toFixed(0)}%)
          </div>
          {Object.entries(drift_diagnostics).map(([sym, d]) => {
            const pct    = Math.abs(d.abs_drift || 0) * 100;
            const thresh = (d.threshold || 0) * 100;
            const over   = d.eligible_for_action;
            return (
              <div key={sym} style={{ marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: titleC }}>{sym}</span>
                  <span style={{ fontSize: 10, fontWeight: 700, color: over ? '#ef4444' : '#10b981' }}>
                    {pct.toFixed(1)}% {over ? '⚠ OVER' : '✓ OK'}
                  </span>
                </div>
                <div style={{ height: 5, borderRadius: 3, background: darkMode ? '#334155' : '#f1f5f9', overflow: 'hidden', position: 'relative' }}>
                  {/* Threshold marker */}
                  <div style={{ position: 'absolute', left: `${thresh}%`, top: 0, bottom: 0, width: 1.5, background: '#f59e0b', zIndex: 1 }} />
                  <div style={{ height: '100%', borderRadius: 3, width: `${Math.min(pct, 100)}%`, background: over ? '#ef4444' : '#10b981', transition: 'width 0.6s' }} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Action buttons */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {ACTIONS.map(a => (
          <button key={a.id} disabled={noAction} style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '10px 12px', borderRadius: 10,
            background: noAction ? (darkMode ? '#1e293b' : '#f8fafc') : (darkMode ? '#0f172a' : '#f0f9ff'),
            border: `1px solid ${noAction ? border : (darkMode ? '#1e40af' : '#bfdbfe')}`,
            cursor: noAction ? 'not-allowed' : 'pointer',
            opacity: noAction ? 0.5 : 1,
            transition: 'background 0.15s, transform 0.1s',
            textAlign: 'left', width: '100%',
          }}
            onMouseEnter={e => { if (!noAction) { e.currentTarget.style.transform = 'translateX(3px)'; } }}
            onMouseLeave={e => { e.currentTarget.style.transform = 'none'; }}
          >
            <span style={{ fontSize: 16 }}>{a.icon}</span>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: titleC }}>{a.label}</div>
              <div style={{ fontSize: 10, color: subC }}>{a.desc}</div>
            </div>
          </button>
        ))}
      </div>

      <style>{`@keyframes slideDown { from { opacity:0; transform:translateY(-8px); } to { opacity:1; transform:translateY(0); } }`}</style>
    </div>
  );
}
