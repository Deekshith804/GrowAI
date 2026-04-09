import React from 'react';

const STOCK_COLORS = { AAPL: '#3b82f6', MSFT: '#a855f7', GOOG: '#22c55e', AMZN: '#f59e0b' };

function RSIBar({ value, darkMode }) {
  const bg  = darkMode ? '#334155' : '#f1f5f9';
  // <30 oversold (green), 30-70 neutral (yellow), >70 overbought (red)
  const color = value < 30 ? '#10b981' : value > 70 ? '#ef4444' : '#f59e0b';
  const label = value < 30 ? 'Oversold' : value > 70 ? 'Overbought' : 'Neutral';
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
        <span style={{ fontSize: 10, fontWeight: 600, color: darkMode ? '#64748b' : '#94a3b8' }}>RSI</span>
        <span style={{ fontSize: 11, fontWeight: 700, color }}>{value?.toFixed(1)} · {label}</span>
      </div>
      <div style={{ height: 5, borderRadius: 3, background: bg, overflow: 'hidden', position: 'relative' }}>
        {/* Zone markers */}
        <div style={{ position: 'absolute', left: '30%', top: 0, bottom: 0, width: 1, background: darkMode ? '#475569' : '#cbd5e1' }} />
        <div style={{ position: 'absolute', left: '70%', top: 0, bottom: 0, width: 1, background: darkMode ? '#475569' : '#cbd5e1' }} />
        <div style={{ height: '100%', borderRadius: 3, width: `${Math.min(value || 0, 100)}%`, background: color, transition: 'width 0.6s' }} />
      </div>
    </div>
  );
}

export default function FeaturesPanel({ features, symbols, darkMode, data }) {
  if (!features || !symbols?.length) return null;

  const bg     = darkMode ? '#1e293b' : '#ffffff';
  const border = darkMode ? '#334155' : '#e2e8f0';
  const titleC = darkMode ? '#f1f5f9' : '#1e293b';
  const subC   = darkMode ? '#94a3b8' : '#64748b';
  const valC   = darkMode ? '#e2e8f0' : '#1e293b';
  const rowBg  = darkMode ? '#0f172a' : '#f8fafc';

  /* ── Derive 1-line prediction insight ── */
  const insightLine = (() => {
    const alloc    = (data?.portfolio?.allocation) || {};
    const entries  = symbols.map(sym => ({
      sym,
      expReturn: (alloc[sym]?.predicted_return || 0),
      confidence: (alloc[sym]?.confidence || 0),
      rsi: features[sym]?.rsi || 50,
    })).filter(e => e.expReturn !== 0);

    if (!entries.length) return null;
    const best = entries.reduce((a, b) => b.expReturn > a.expReturn ? b : a);
    const confLabel = best.confidence > 0.8 ? 'high' : best.confidence > 0.5 ? 'moderate' : 'low';
    const rsiNote   = best.rsi > 70 ? ' (overbought, watch RSI)' : best.rsi < 30 ? ' (oversold, may recover)' : '';
    return `${best.sym} has highest expected return (${(best.expReturn * 100).toFixed(3)}%) with ${confLabel} confidence${rsiNote}.`;
  })();

  return (
    <div style={{ background: bg, border: `1px solid ${border}`, borderRadius: 14, padding: 20 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: titleC, marginBottom: 4 }}>Technical Features</div>
      <div style={{ fontSize: 11, color: subC, marginBottom: insightLine ? 10 : 16 }}>Latest snapshot from feature engineering pipeline</div>

      {/* ── 1-line prediction insight ── */}
      {insightLine && (
        <div style={{
          padding: '8px 12px', borderRadius: 8, marginBottom: 14,
          background: darkMode ? 'rgba(59,130,246,0.08)' : '#eff6ff',
          border: `1px solid ${darkMode ? 'rgba(59,130,246,0.2)' : '#bfdbfe'}`,
          fontSize: 11, color: darkMode ? '#93c5fd' : '#1e40af',
          lineHeight: 1.5,
        }}>
          💡 {insightLine}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(symbols.length, 3)}, 1fr)`, gap: 12 }}>
        {symbols.map(sym => {
          const f = features[sym];
          if (!f) return null;
          const color = STOCK_COLORS[sym] || '#6366f1';
          return (
            <div key={sym} style={{
              background: rowBg, borderRadius: 10, padding: 14,
              border: `1px solid ${border}`,
              borderTop: `3px solid ${color}`,
            }}>
              <div style={{ fontSize: 14, fontWeight: 800, color, marginBottom: 12 }}>{sym}</div>

              {/* Price */}
              <div style={{ marginBottom: 10 }}>
                <div style={{ fontSize: 9, fontWeight: 600, color: subC, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Close Price</div>
                <div style={{ fontSize: 20, fontWeight: 800, color: valC }}>${f.Close?.toFixed(2)}</div>
              </div>

              {/* Metrics grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
                {[
                  { label: 'MA-10',      val: `$${f.ma_10?.toFixed(2) || '—'}` },
                  { label: 'MA-20',      val: `$${f.ma_20?.toFixed(2) || '—'}` },
                  { label: 'Volatility', val: `${((f.volatility || 0) * 100).toFixed(2)}%` },
                  { label: 'Returns',    val: `${((f.returns || 0) * 100).toFixed(2)}%` },
                ].map(m => (
                  <div key={m.label}>
                    <div style={{ fontSize: 9, fontWeight: 600, color: subC, textTransform: 'uppercase' }}>{m.label}</div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: valC }}>{m.val}</div>
                  </div>
                ))}
              </div>

              {/* RSI */}
              <RSIBar value={f.rsi} darkMode={darkMode} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
