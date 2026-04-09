import React from 'react';

/* ─── Action vocabulary ────────────────────────────────────────────────────── */
const ACTION_CFG = {
  FULL_INVEST: {
    label:   'Strong opportunity → invest',
    badge:   'FULL INVEST',
    bg:      '#d1fae5',
    text:    '#065f46',
    border:  '#6ee7b7',
    icon:    '🟢',
    bar:     '#10b981',
  },
  PARTIAL: {
    label:   'Selective allocation recommended',
    badge:   'PARTIAL',
    bg:      '#fef3c7',
    text:    '#78350f',
    border:  '#fcd34d',
    icon:    '🟡',
    bar:     '#f59e0b',
  },
  NO_ACTION: {
    label:   'No strong opportunity → capital preserved',
    badge:   'NO ACTION',
    bg:      '#f1f5f9',
    text:    '#475569',
    border:  '#cbd5e1',
    icon:    '⚫',
    bar:     '#94a3b8',
  },
};

function cfg(action) {
  return ACTION_CFG[action] || ACTION_CFG.NO_ACTION;
}

export default function DecisionTable({ decision, darkMode }) {
  if (!decision) return null;
  const { actions, overall_confidence, llm_explanation } = decision;
  if (!actions || Object.keys(actions).length === 0) return null;

  const bg    = darkMode ? '#1e293b' : '#ffffff';
  const bdr   = darkMode ? '#334155' : '#e2e8f0';
  const ttl   = darkMode ? '#f1f5f9' : '#1e293b';
  const sub   = darkMode ? '#94a3b8' : '#64748b';
  const rBg   = darkMode ? '#0f172a' : '#f8fafc';
  const thC   = darkMode ? '#475569' : '#94a3b8';

  /* Derive overall sentiment from action majority */
  const actionList = Object.values(actions).map(a => a.action || 'NO_ACTION');
  const hasInvest  = actionList.some(a => a === 'FULL_INVEST');
  const hasPartial = actionList.some(a => a === 'PARTIAL');
  const sentiment  = hasInvest ? 'Invest' : hasPartial ? 'Selective' : 'Hold';
  const sentColor  = hasInvest ? '#10b981' : hasPartial ? '#f59e0b' : '#94a3b8';

  return (
    <div style={{ background: bg, border: `1px solid ${bdr}`, borderRadius: 14, padding: 20 }}>

      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: ttl }}>Decision Engine</div>
          <div style={{ fontSize: 11, color: sub, marginTop: 2 }}>AI-driven investment recommendations</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 9, color: sub, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Overall Confidence</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: '#3b82f6', lineHeight: 1.1 }}>
            {((overall_confidence || 0) * 100).toFixed(1)}%
          </div>
          <div style={{ fontSize: 10, fontWeight: 700, color: sentColor, marginTop: 2 }}>
            System: {sentiment}
          </div>
        </div>
      </div>

      {/* ── Action rows (card style, no table) ── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
        {Object.entries(actions).map(([sym, act]) => {
          const c    = cfg(act.action);
          const conf = (act.confidence || 0) * 100;
          const expR = (act.reason?.expected_return || 0) * 100;
          return (
            <div key={sym} style={{
              display: 'grid', gridTemplateColumns: '56px 1fr 90px 80px 90px',
              alignItems: 'center', gap: 10,
              padding: '10px 14px', borderRadius: 10,
              background: darkMode ? rBg : '#f8fafc',
              border: `1px solid ${bdr}`,
              borderLeft: `4px solid ${c.bar}`,
            }}>
              {/* Symbol */}
              <div style={{ fontSize: 14, fontWeight: 800, color: ttl }}>{sym}</div>

              {/* Action meaning */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                  <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 8px', borderRadius: 5,
                    background: c.bg, color: c.text, border: `1px solid ${c.border}` }}>
                    {c.icon} {c.badge}
                  </span>
                </div>
                <div style={{ fontSize: 10, color: sub, lineHeight: 1.4 }}>{c.label}</div>
              </div>

              {/* Size */}
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 8, color: thC, textTransform: 'uppercase', marginBottom: 2 }}>Size</div>
                <div style={{ fontSize: 11, fontWeight: 700, color: ttl, textTransform: 'capitalize' }}>{act.size || '—'}</div>
              </div>

              {/* Confidence */}
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 8, color: thC, textTransform: 'uppercase', marginBottom: 2 }}>Confidence</div>
                <div style={{ fontSize: 13, fontWeight: 800, color: conf > 50 ? '#10b981' : '#f59e0b' }}>
                  {conf.toFixed(1)}%
                </div>
                <div style={{ height: 3, borderRadius: 2, background: bdr, marginTop: 3 }}>
                  <div style={{ height: '100%', width: `${conf}%`, borderRadius: 2,
                    background: conf > 50 ? '#10b981' : '#f59e0b', transition: 'width 0.6s' }} />
                </div>
              </div>

              {/* Expected return */}
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 8, color: thC, textTransform: 'uppercase', marginBottom: 2 }}>Exp. Return</div>
                <div style={{ fontSize: 13, fontWeight: 800, color: expR >= 0 ? '#10b981' : '#ef4444' }}>
                  {expR >= 0 ? '+' : ''}{expR.toFixed(4)}%
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Intelligence summary line ── */}
      {(() => {
        const best = Object.entries(actions).reduce((acc, [sym, act]) => {
          const r = (act.reason?.expected_return || 0);
          return r > (acc.r || -Infinity) ? { sym, r, conf: act.confidence || 0 } : acc;
        }, {});
        if (!best.sym) return null;
        return (
          <div style={{
            padding: '8px 12px', borderRadius: 8, marginBottom: 12,
            background: darkMode ? 'rgba(16,185,129,0.08)' : '#f0fdf4',
            border: `1px solid ${darkMode ? 'rgba(16,185,129,0.2)' : '#bbf7d0'}`,
            fontSize: 11, color: sub, lineHeight: 1.5,
          }}>
            💡 <strong style={{ color: '#10b981' }}>{best.sym}</strong> has the highest expected return
            with <strong style={{ color: '#10b981' }}>{(best.conf * 100).toFixed(0)}%</strong> confidence.
            {Object.entries(actions).find(([s, a]) => a.action === 'NO_ACTION') &&
              ` Capital for non-allocated assets is preserved.`}
          </div>
        );
      })()}

      {/* LLM Explanation */}
      {llm_explanation && (
        <div style={{
          padding: '12px 14px', borderRadius: 10,
          background: darkMode ? 'rgba(59,130,246,0.08)' : '#eff6ff',
          border: `1px solid ${darkMode ? 'rgba(59,130,246,0.2)' : '#bfdbfe'}`,
        }}>
          <div style={{ fontSize: 9, fontWeight: 700, color: '#3b82f6', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>
            💬 AI Decision Explanation
          </div>
          <div style={{ fontSize: 12, color: darkMode ? '#94a3b8' : '#475569', lineHeight: 1.7 }}>
            {llm_explanation}
          </div>
        </div>
      )}
    </div>
  );
}
