import React from 'react';

/* ── Helper: capitalize first letter of each word ── */
function titleCase(str) {
  return str?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) || '';
}

const TAG_COLORS = {
  bullish: { bg: '#d1fae5', text: '#065f46', border: '#6ee7b7' },
  bearish: { bg: '#fee2e2', text: '#7f1d1d', border: '#fca5a5' },
  neutral: { bg: '#fef3c7', text: '#78350f', border: '#fcd34d' },
  info:    { bg: '#eff6ff', text: '#1e40af', border: '#93c5fd' },
};
const TAG_COLORS_DARK = {
  bullish: { bg: 'rgba(16,185,129,0.15)', text: '#34d399', border: 'rgba(52,211,153,0.3)' },
  bearish: { bg: 'rgba(239,68,68,0.15)',  text: '#f87171', border: 'rgba(248,113,113,0.3)' },
  neutral: { bg: 'rgba(245,158,11,0.15)', text: '#fbbf24', border: 'rgba(251,191,36,0.3)'  },
  info:    { bg: 'rgba(59,130,246,0.15)', text: '#60a5fa', border: 'rgba(96,165,250,0.3)'  },
};

function Tag({ label, color, darkMode }) {
  const c = (darkMode ? TAG_COLORS_DARK : TAG_COLORS)[color] || TAG_COLORS.neutral;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      padding: '2px 9px', borderRadius: 5, fontSize: 10,
      fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em',
      border: `1px solid ${c.border}`, background: c.bg, color: c.text,
    }}>
      {label}
    </span>
  );
}

function StatPill({ label, value, darkMode }) {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      padding: '6px 10px', borderRadius: 8,
      background: darkMode ? '#0f172a' : '#f8fafc',
      border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}`,
    }}>
      <span style={{ fontSize: 9, color: darkMode ? '#64748b' : '#94a3b8', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</span>
      <span style={{ fontSize: 12, fontWeight: 700, color: darkMode ? '#cbd5e1' : '#334155', marginTop: 1 }}>{value}</span>
    </div>
  );
}

export default function InsightsPanel({ insights, metrics, darkMode }) {
  if (!insights || insights.length === 0) return null;

  const stockInsights = insights.filter(i => i.type === 'trend');
  const strategic     = insights.find(i => i.type === 'strategic');

  const bg     = darkMode ? '#1e293b' : '#ffffff';
  const borderC = darkMode ? '#334155' : '#e2e8f0';
  const hdrC   = darkMode ? '#475569' : '#94a3b8';
  const titleC = darkMode ? '#f1f5f9' : '#1e293b';
  const divC   = darkMode ? '#334155' : '#f1f5f9';
  const trendC = darkMode ? '#64748b' : '#94a3b8';

  return (
    <div style={{
      background: bg, borderRadius: 12, border: `1px solid ${borderC}`,
      boxShadow: '0 1px 3px rgba(0,0,0,0.06)', padding: '20px',
      display: 'flex', flexDirection: 'column', height: '100%',
      transition: 'background 0.25s, border-color 0.25s',
    }}>
      {/* Section title */}
      <div style={{
        fontSize: 10, fontWeight: 700, textTransform: 'uppercase',
        letterSpacing: '0.1em', color: hdrC, marginBottom: 16,
        paddingBottom: 12, borderBottom: `1px solid ${divC}`,
      }}>
        Executive Insights
      </div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 0 }}>

        {/* ── Per-stock insights ── */}
        {stockInsights.map((insight, idx) => {
          const m          = metrics?.stockMetrics?.[insight.symbol];
          const trendLabel = insight.color === 'bullish' ? 'Bullish Trend'
                           : insight.color === 'bearish' ? 'Bearish Signal'
                           : 'Neutral';

          /* Clean human-readable outlook  */
          const outlookMap = {
            strong_growth:   'Strong growth outlook',
            neutral:         'Neutral outlook detected',
            moderate_growth: 'Moderate growth expected',
            high_risk:       'Elevated risk detected',
          };
          const displayTitle = outlookMap[
            metrics?.stockMetrics?.[insight.symbol] ? insight.title?.replace('Strong growth outlook','strong_growth') : insight.title
          ] || insight.title;

          return (
            <div
              key={idx}
              style={{ paddingBottom: 16, marginBottom: 16, borderBottom: `1px solid ${divC}` }}
            >
              {/* Tag row */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <Tag label={`${insight.symbol} Analysis`} color={insight.color} darkMode={darkMode} />
                <span style={{ fontSize: 11, color: trendC, fontWeight: 500 }}>{trendLabel}</span>
              </div>

              {/* Title — NO formula, plain text */}
              <div style={{ fontSize: 14, fontWeight: 700, color: titleC, marginBottom: 10 }}>
                {insight.title}
              </div>

              {/* Stat pills */}
              {m && (
                <div style={{ display: 'flex', gap: 8 }}>
                  <StatPill darkMode={darkMode} label="Confidence"  value={`${m.confidenceScore.toFixed(1)}%`} />
                  <StatPill darkMode={darkMode} label="Volatility"  value={`${(m.volatility * 100).toFixed(2)}%`} />
                  <StatPill darkMode={darkMode} label="Sharpe"      value={m.sharpeRatio.toFixed(3)} />
                </div>
              )}
            </div>
          );
        })}

        {/* ── Strategic Summary ── */}
        {strategic && (
          <div style={{
            background: darkMode ? 'rgba(59,130,246,0.08)' : '#eff6ff',
            border: `1px solid ${darkMode ? 'rgba(59,130,246,0.2)' : '#bfdbfe'}`,
            borderRadius: 10, padding: '14px',
            transition: 'background 0.25s',
          }}>
            <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: darkMode ? '#60a5fa' : '#1d4ed8', marginBottom: 8 }}>
              Strategic Summary
            </div>

            {/* Action decision */}
            <div style={{ fontSize: 14, fontWeight: 700, color: titleC, marginBottom: 6 }}>
              {strategic.title}
            </div>

            {/* Reason sentence — plain English, no formula */}
            <div style={{ fontSize: 12, color: darkMode ? '#94a3b8' : '#475569', lineHeight: 1.6, marginBottom: 10 }}>
              {strategic.body}
            </div>

            {/* Trust score + confidence as visual bars */}
            <div style={{ display: 'flex', gap: 10 }}>
              {[
                { label: 'Trust Score',  val: strategic.trustScore,                    pct: (strategic.trustScore || 0) * 100,   color: '#10b981' },
                { label: 'Confidence',   val: metrics?.overallConfidence,              pct: (metrics?.overallConfidence || 0) * 100, color: '#3b82f6' },
              ].map(({ label, val, pct, color }) => (
                <div key={label} style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: 9, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: darkMode ? '#64748b' : '#94a3b8' }}>{label}</span>
                    <span style={{ fontSize: 10, fontWeight: 700, color: color }}>{val ? val.toFixed(2) : '—'}</span>
                  </div>
                  <div style={{ height: 5, borderRadius: 4, background: darkMode ? '#334155' : '#e2e8f0', overflow: 'hidden' }}>
                    <div style={{ height: '100%', borderRadius: 4, width: `${pct}%`, background: color, transition: 'width 0.6s ease' }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── LLM explanation ── clean sentence, no formula ── */}
        {metrics?.llmExplanation && (
          <div style={{ marginTop: 12, fontSize: 11, color: darkMode ? '#64748b' : '#94a3b8', lineHeight: 1.7 }}>
            💬 {metrics.llmExplanation}
          </div>
        )}
      </div>
    </div>
  );
}
