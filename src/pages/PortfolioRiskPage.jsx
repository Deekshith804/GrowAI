import React, { useMemo } from 'react';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, ResponsiveContainer, RadialBarChart, RadialBar,
} from 'recharts';

const STOCK_COLORS  = { AAPL: '#3b82f6', GOOG: '#22c55e', MSFT: '#a855f7', AMZN: '#f59e0b' };
const RISK_COLORS   = { low: '#10b981', medium: '#f59e0b', high: '#ef4444' };
const PIE_COLORS    = ['#3b82f6', '#22c55e', '#a855f7', '#f59e0b'];

function Card({ title, subtitle, children, darkMode, style = {} }) {
  return (
    <div style={{
      background: darkMode ? '#1e293b' : '#ffffff',
      border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}`,
      borderRadius: 14, padding: 20,
      transition: 'background 0.25s, border-color 0.25s',
      ...style,
    }}>
      {title && (
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: darkMode ? '#f1f5f9' : '#1e293b' }}>{title}</div>
          {subtitle && <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>{subtitle}</div>}
        </div>
      )}
      {children}
    </div>
  );
}

function ProgressBar({ label, value, pct, color, darkMode, showValue = true }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
        <span style={{ fontSize: 11, fontWeight: 600, color: darkMode ? '#94a3b8' : '#64748b' }}>{label}</span>
        {showValue && <span style={{ fontSize: 12, fontWeight: 700, color }}>{value}</span>}
      </div>
      <div style={{ height: 8, borderRadius: 4, background: darkMode ? '#334155' : '#f1f5f9', overflow: 'hidden' }}>
        <div style={{ height: '100%', borderRadius: 4, width: `${Math.min(pct, 100)}%`, background: color, transition: 'width 0.9s ease' }} />
      </div>
    </div>
  );
}

const CustomTooltip = ({ active, payload, label, darkMode }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: darkMode ? '#1e293b' : '#fff', border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}`, borderRadius: 10, padding: '10px 14px', fontSize: 12 }}>
      <div style={{ fontWeight: 600, color: '#94a3b8', marginBottom: 5 }}>{label}</div>
      {payload.map(e => (
        <div key={e.name || e.dataKey} style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 3 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: e.color || e.fill }} />
          <span style={{ color: darkMode ? '#94a3b8' : '#64748b' }}>{e.name || e.dataKey}:</span>
          <span style={{ fontWeight: 700, color: darkMode ? '#f1f5f9' : '#1e293b' }}>
            {typeof e.value === 'number' ? `${(e.value * 100).toFixed(2)}%` : e.value}
          </span>
        </div>
      ))}
    </div>
  );
};

/* Donut center label */
const renderCustomLabel = ({ cx, cy, name, value, darkMode }) => null;

export default function PortfolioRiskPage({ data, metrics, darkMode }) {
  if (!data || !metrics) return null;

  const {
    symbols, portfolio, what_if, decision, trust_score,
    components, final_decision, finance_metrics,
  } = data;

  const tickC  = darkMode ? '#475569' : '#94a3b8';
  const gridC  = darkMode ? '#1e293b' : '#f1f5f9';
  const titleC = darkMode ? '#f1f5f9' : '#1e293b';
  const subC   = darkMode ? '#64748b' : '#94a3b8';
  const muted  = darkMode ? '#94a3b8' : '#64748b';
  const valC   = darkMode ? '#e2e8f0' : '#1e293b';

  /* ── Allocation pie data ── */
  const pieData = useMemo(() => {
    return symbols.map(sym => ({
      name: sym,
      value: portfolio?.allocation?.[sym]?.weight || 0,
      dollar: portfolio?.allocation?.[sym]?.dollar_allocation || 0,
    }));
  }, [symbols, portfolio]);

  /* ── What-if comparison bar data ── */
  const whatIfData = useMemo(() => {
    if (!what_if) return [];
    return symbols.map(sym => ({
      symbol: sym,
      Low:    parseFloat(((what_if.allocations?.low?.[sym]?.weight || 0) * 100).toFixed(2)),
      Medium: parseFloat(((what_if.allocations?.medium?.[sym]?.weight || 0) * 100).toFixed(2)),
      High:   parseFloat(((what_if.allocations?.high?.[sym]?.weight || 0) * 100).toFixed(2)),
    }));
  }, [symbols, what_if]);

  /* ── Trust score radial ── */
  const trustData = useMemo(() => {
    if (!components) return [];
    return [
      { name: 'Data Quality',        value: parseFloat((components.data_quality * 100).toFixed(1)),        fill: '#10b981' },
      { name: 'Model Confidence',    value: parseFloat((components.model_confidence * 100).toFixed(1)),    fill: '#3b82f6' },
      { name: 'Signal Consistency',  value: parseFloat((components.signal_consistency * 100).toFixed(1)), fill: '#f59e0b' },
    ];
  }, [components]);

  /* ── Risk vs Return per symbol ── */
  const riskReturnData = useMemo(() => {
    return symbols.map(sym => ({
      symbol: sym,
      Risk:           parseFloat(((finance_metrics?.[sym]?.risk || 0) * 100).toFixed(4)),
      'Exp. Return':  parseFloat(((finance_metrics?.[sym]?.expected_return || 0) * 100).toFixed(4)),
      'Sharpe Ratio': parseFloat((finance_metrics?.[sym]?.sharpe_ratio || 0).toFixed(4)),
    }));
  }, [symbols, finance_metrics]);

  const isBullDecision = final_decision?.status === 'INVEST';
  const trustPct = (trust_score || 0) * 100;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

      {/* ── Page Header ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 800, color: titleC, margin: 0 }}>Portfolio Risk</h1>
          <p style={{ fontSize: 12, color: subC, margin: '4px 0 0' }}>
            Risk level: <strong style={{ textTransform: 'capitalize', color: RISK_COLORS[data.risk_level] || '#94a3b8' }}>{data.risk_level}</strong>
            &nbsp;· Portfolio volatility: <strong style={{ color: '#f59e0b' }}>{((portfolio?.volatility || 0) * 100).toFixed(3)}%</strong>
          </p>
        </div>
        {/* Final decision badge */}
        <div style={{
          padding: '10px 20px', borderRadius: 10, fontWeight: 800, fontSize: 14,
          background: isBullDecision ? '#d1fae5' : '#fee2e2',
          color: isBullDecision ? '#065f46' : '#7f1d1d',
          border: `1px solid ${isBullDecision ? '#6ee7b7' : '#fca5a5'}`,
        }}>
          {isBullDecision ? '✅ INVEST' : '⛔ HOLD'} — {final_decision?.reason}
        </div>
      </div>

      {/* ── Trust Score + Components row ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 14 }}>
        {/* Trust score dial */}
        <Card darkMode={darkMode} title="Overall Trust Score" subtitle="Composite reliability of AI pipeline">
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ position: 'relative', width: 140, height: 140 }}>
              <RadialBarChart
                width={140} height={140}
                cx={70} cy={70}
                innerRadius={45} outerRadius={65}
                data={[{ name: 'Trust', value: trustPct, fill: trustPct > 75 ? '#10b981' : trustPct > 50 ? '#f59e0b' : '#ef4444' }]}
                startAngle={225} endAngle={-45}
              >
                <RadialBar dataKey="value" cornerRadius={6} background={{ fill: darkMode ? '#334155' : '#f1f5f9' }} />
              </RadialBarChart>
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ fontSize: 22, fontWeight: 800, color: trustPct > 75 ? '#10b981' : '#f59e0b' }}>{(trust_score || 0).toFixed(2)}</div>
                <div style={{ fontSize: 9, color: '#94a3b8', fontWeight: 600 }}>TRUST SCORE</div>
              </div>
            </div>

            {/* Component bars */}
            <div style={{ width: '100%', marginTop: 8 }}>
              {trustData.map(d => (
                <ProgressBar
                  key={d.name} darkMode={darkMode}
                  label={d.name} value={`${d.value.toFixed(1)}%`}
                  pct={d.value} color={d.fill}
                />
              ))}
            </div>
          </div>
        </Card>

        {/* Per-symbol decision cards */}
        <Card darkMode={darkMode} title="Decision Engine" subtitle="AI-driven buy/hold/sell recommendations per symbol">
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${symbols.length}, 1fr)`, gap: 12 }}>
            {symbols.map(sym => {
              const act  = decision?.actions?.[sym];
              const isBuy = act?.action === 'BUY';
              const conf  = (act?.confidence || 0) * 100;
              return (
                <div key={sym} style={{
                  padding: 14, borderRadius: 10,
                  background: darkMode ? '#0f172a' : '#f8fafc',
                  border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}`,
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <span style={{ fontSize: 14, fontWeight: 800, color: STOCK_COLORS[sym] }}>{sym}</span>
                    <span style={{
                      fontSize: 10, fontWeight: 700, padding: '3px 10px', borderRadius: 6,
                      background: isBuy ? '#d1fae5' : '#fee2e2',
                      color: isBuy ? '#065f46' : '#7f1d1d',
                    }}>
                      {act?.size?.toUpperCase()} {act?.action}
                    </span>
                  </div>

                  {[
                    { label: 'Action Confidence',  val: `${conf.toFixed(1)}%`,                                        pct: conf,    color: STOCK_COLORS[sym] },
                    { label: 'Expected Return',     val: `${((act?.reason?.expected_return || 0) * 100).toFixed(4)}%`, pct: Math.abs(act?.reason?.expected_return || 0) * 500,  color: '#10b981' },
                    { label: 'Volatility',          val: `${((act?.reason?.volatility || 0) * 100).toFixed(3)}%`,      pct: (act?.reason?.volatility || 0) * 200, color: '#f59e0b' },
                  ].map(item => (
                    <ProgressBar key={item.label} darkMode={darkMode} label={item.label} value={item.val} pct={item.pct} color={item.color} />
                  ))}

                  <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                    <div style={{ flex: 1, textAlign: 'center', padding: '6px 0', borderRadius: 8, background: darkMode ? '#1e293b' : '#ffffff', border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}` }}>
                      <div style={{ fontSize: 9, color: '#94a3b8', textTransform: 'uppercase' }}>Weight</div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: STOCK_COLORS[sym] }}>
                        {((act?.reason?.weight || 0) * 100).toFixed(1)}%
                      </div>
                    </div>
                    <div style={{ flex: 1, textAlign: 'center', padding: '6px 0', borderRadius: 8, background: darkMode ? '#1e293b' : '#ffffff', border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}` }}>
                      <div style={{ fontSize: 9, color: '#94a3b8', textTransform: 'uppercase' }}>Allocation</div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: valC }}>
                        ₹{(portfolio?.allocation?.[sym]?.dollar_allocation || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Overall confidence */}
          <div style={{ marginTop: 14, padding: '10px 14px', borderRadius: 10, background: darkMode ? 'rgba(59,130,246,0.08)' : '#eff6ff', border: `1px solid ${darkMode ? 'rgba(59,130,246,0.2)' : '#bfdbfe'}` }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: '#3b82f6' }}>Overall Confidence</span>
              <span style={{ fontSize: 13, fontWeight: 800, color: '#3b82f6' }}>
                {((decision?.overall_confidence || 0) * 100).toFixed(1)}%
              </span>
            </div>
            <div style={{ height: 6, borderRadius: 4, background: darkMode ? '#334155' : '#dbeafe', overflow: 'hidden' }}>
              <div style={{ height: '100%', borderRadius: 4, width: `${(decision?.overall_confidence || 0) * 100}%`, background: '#3b82f6', transition: 'width 0.9s ease' }} />
            </div>
            {decision?.llm_explanation && (
              <div style={{ fontSize: 11, color: muted, marginTop: 8, lineHeight: 1.6 }}>{decision.llm_explanation}</div>
            )}
          </div>
        </Card>
      </div>

      {/* ── Allocation Pie + What-If bar ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 14 }}>
        {/* Pie chart */}
        <Card darkMode={darkMode} title="Current Portfolio Allocation" subtitle="Weight distribution by symbol">
          <div style={{ height: 200, display: 'flex', gap: 16, alignItems: 'center' }}>
            <div style={{ flex: 1 }}>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie
                    data={pieData} cx="50%" cy="50%"
                    innerRadius={50} outerRadius={80}
                    dataKey="value" paddingAngle={3}
                    animationDuration={800}
                  >
                    {pieData.map((entry, i) => (
                      <Cell key={entry.name} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val, name) => [`${(val * 100).toFixed(2)}%`, name]}
                    contentStyle={{ background: darkMode ? '#1e293b' : '#fff', border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}`, borderRadius: 8, fontSize: 12 }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            {/* Legend */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: '0 0 130px' }}>
              {pieData.map((d, i) => (
                <div key={d.name}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                    <div style={{ width: 10, height: 10, borderRadius: 3, background: PIE_COLORS[i] }} />
                    <span style={{ fontSize: 12, fontWeight: 700, color: valC }}>{d.name}</span>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 800, color: PIE_COLORS[i], marginLeft: 18 }}>{(d.value * 100).toFixed(2)}%</div>
                  <div style={{ fontSize: 10, color: muted, marginLeft: 18 }}>₹{d.dollar.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</div>
                </div>
              ))}
              <div style={{ borderTop: `1px solid ${darkMode ? '#334155' : '#f1f5f9'}`, paddingTop: 8, marginLeft: 18 }}>
                <div style={{ fontSize: 10, color: muted }}>Portfolio Volatility</div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#f59e0b' }}>
                  {((portfolio?.volatility || 0) * 100).toFixed(3)}%
                </div>
                <div style={{ fontSize: 10, color: muted, marginTop: 4 }}>Exp. Return</div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#10b981' }}>
                  {((portfolio?.expected_return || 0) * 100).toFixed(4)}%
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* What-if bar */}
        <Card darkMode={darkMode} title="What-If Scenario Analysis" subtitle="Allocation weights under Low / Medium / High risk profiles">
          <div style={{ height: 200 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={whatIfData} margin={{ top: 4, right: 4, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridC} vertical={false} />
                <XAxis dataKey="symbol" tick={{ fontSize: 11, fill: tickC }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 9, fill: tickC }} tickLine={false} axisLine={false} tickFormatter={v => `${v}%`} />
                <Tooltip
                  formatter={(val) => [`${val}%`]}
                  contentStyle={{ background: darkMode ? '#1e293b' : '#fff', border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}`, borderRadius: 8, fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Low"    fill={RISK_COLORS.low}    radius={[3, 3, 0, 0]} />
                <Bar dataKey="Medium" fill={RISK_COLORS.medium} radius={[3, 3, 0, 0]} />
                <Bar dataKey="High"   fill={RISK_COLORS.high}   radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* ── Risk vs Return bars ── */}
      <Card darkMode={darkMode} title="Risk vs Expected Return vs Sharpe" subtitle="Side-by-side comparison of key risk-adjusted metrics per symbol">
        <div style={{ height: 220 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={riskReturnData} margin={{ top: 4, right: 4, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridC} vertical={false} />
              <XAxis dataKey="symbol" tick={{ fontSize: 11, fill: tickC }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 9, fill: tickC }} tickLine={false} axisLine={false} tickFormatter={v => `${v}%`} />
              <Tooltip
                formatter={(val, name) => [name === 'Sharpe Ratio' ? val : `${val}%`, name]}
                contentStyle={{ background: darkMode ? '#1e293b' : '#fff', border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}`, borderRadius: 8, fontSize: 12 }}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="Risk"          fill="#ef4444" radius={[3, 3, 0, 0]} />
              <Bar dataKey="Exp. Return"   fill="#10b981" radius={[3, 3, 0, 0]} />
              <Bar dataKey="Sharpe Ratio"  fill="#3b82f6" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

    </div>
  );
}
