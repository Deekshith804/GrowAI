import React from 'react';
import { RadialBarChart, RadialBar, ResponsiveContainer } from 'recharts';

/* ── Trust interpretation thresholds ────────────────────────────────────────── */
function trustInterpretation(score) {
  if (score >= 0.75) return {
    verdict: 'Safe to execute',
    detail:  'AI pipeline is reliable. Proceed with high confidence.',
    color:   '#10b981',
    icon:    '✅',
    bg:      { dark: 'rgba(16,185,129,0.08)', light: '#f0fdf4' },
    bdr:     { dark: 'rgba(16,185,129,0.25)', light: '#bbf7d0' },
  };
  if (score >= 0.5) return {
    verdict: 'Use caution',
    detail:  'Pipeline confidence is moderate. Review signals before committing capital.',
    color:   '#f59e0b',
    icon:    '⚠️',
    bg:      { dark: 'rgba(245,158,11,0.08)', light: '#fffbeb' },
    bdr:     { dark: 'rgba(245,158,11,0.25)', light: '#fde68a' },
  };
  return {
    verdict: 'Avoid execution',
    detail:  'Low pipeline reliability. Do not act on these signals.',
    color:   '#ef4444',
    icon:    '🚫',
    bg:      { dark: 'rgba(239,68,68,0.08)', light: '#fef2f2' },
    bdr:     { dark: 'rgba(239,68,68,0.25)', light: '#fecaca' },
  };
}

export default function TrustGauge({ trust, darkMode }) {
  if (!trust) return null;
  const { trust_score, components } = trust;
  const pct        = (trust_score || 0) * 100;
  const gaugeColor = pct > 75 ? '#10b981' : pct > 50 ? '#f59e0b' : '#ef4444';
  const interp     = trustInterpretation(trust_score || 0);

  const bg    = darkMode ? '#1e293b' : '#ffffff';
  const bdr   = darkMode ? '#334155' : '#e2e8f0';
  const ttl   = darkMode ? '#f1f5f9' : '#1e293b';
  const sub   = darkMode ? '#94a3b8' : '#64748b';
  const barBg = darkMode ? '#334155' : '#f1f5f9';

  const compData = [
    { key: 'data_quality',       label: 'Data Quality',       color: '#10b981', value: components?.data_quality },
    { key: 'model_confidence',   label: 'Model Confidence',   color: '#3b82f6', value: components?.model_confidence },
    { key: 'signal_consistency', label: 'Signal Consistency', color: '#f59e0b', value: components?.signal_consistency },
  ].filter(c => c.value != null);

  return (
    <div style={{ background: bg, border: `1px solid ${bdr}`, borderRadius: 14, padding: 20 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: ttl, marginBottom: 2 }}>Trust Score</div>
      <div style={{ fontSize: 11, color: sub, marginBottom: 14 }}>Composite AI pipeline reliability</div>

      {/* Gauge */}
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 10 }}>
        <div style={{ position: 'relative', width: 150, height: 150 }}>
          <ResponsiveContainer width={150} height={150}>
            <RadialBarChart
              cx={75} cy={75} innerRadius={48} outerRadius={68}
              startAngle={225} endAngle={-45}
              data={[{ value: pct, fill: gaugeColor }]}
            >
              <RadialBar dataKey="value" cornerRadius={6} background={{ fill: barBg }} />
            </RadialBarChart>
          </ResponsiveContainer>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ fontSize: 26, fontWeight: 800, color: gaugeColor, lineHeight: 1 }}>{(trust_score || 0).toFixed(2)}</div>
            <div style={{ fontSize: 9, fontWeight: 600, color: sub, textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: 2 }}>Trust</div>
          </div>
        </div>
      </div>

      {/* ── Interpretation badge ── */}
      <div style={{
        padding: '10px 12px', borderRadius: 8, marginBottom: 14,
        background: darkMode ? interp.bg.dark : interp.bg.light,
        border: `1px solid ${darkMode ? interp.bdr.dark : interp.bdr.light}`,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
          <span style={{ fontSize: 13 }}>{interp.icon}</span>
          <span style={{ fontSize: 12, fontWeight: 800, color: interp.color }}>{interp.verdict}</span>
        </div>
        <div style={{ fontSize: 10, color: sub, lineHeight: 1.5 }}>{interp.detail}</div>

        {/* Scale legend */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 8, color: sub }}>
          <span style={{ color: '#ef4444', fontWeight: 700 }}>{'< 0.5 Avoid'}</span>
          <span style={{ color: '#f59e0b', fontWeight: 700 }}>{'0.5–0.75 Caution'}</span>
          <span style={{ color: '#10b981', fontWeight: 700 }}>{'>0.75 Execute'}</span>
        </div>
      </div>

      {/* Component bars */}
      {compData.map(c => {
        const val = (c.value || 0) * 100;
        return (
          <div key={c.key} style={{ marginBottom: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: sub }}>{c.label}</span>
              <span style={{ fontSize: 11, fontWeight: 700, color: c.color }}>{val.toFixed(1)}%</span>
            </div>
            <div style={{ height: 6, borderRadius: 4, background: barBg, overflow: 'hidden' }}>
              <div style={{ height: '100%', borderRadius: 4, width: `${val}%`, background: c.color, transition: 'width 0.8s ease' }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
