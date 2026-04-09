import React, { useMemo } from 'react';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, ResponsiveContainer, RadialBarChart, RadialBar,
  ReferenceLine,
} from 'recharts';
import RebalancerCard from '../components/RebalancerCard';

const STOCK_COLORS = { AAPL: '#3b82f6', GOOG: '#22c55e', MSFT: '#a855f7', AMZN: '#f59e0b' };
const RISK_COLORS  = { low: '#10b981', medium: '#f59e0b', high: '#ef4444' };
const PIE_COLORS   = ['#3b82f6', '#22c55e', '#a855f7', '#f59e0b'];

function Card({ title, subtitle, children, darkMode, style = {} }) {
  return (
    <div style={{
      background: darkMode ? '#1e293b' : '#ffffff',
      border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}`,
      borderRadius: 10, padding: '14px 16px', overflow: 'hidden',
      transition: 'background 0.2s, border-color 0.2s',
      ...style,
    }}>
      {title && (
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: darkMode ? '#64748b' : '#94a3b8' }}>{title}</div>
          {subtitle && <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>{subtitle}</div>}
        </div>
      )}
      {children}
    </div>
  );
}

function ProgressBar({ label, value, pct, color, darkMode }) {
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <span style={{ fontSize: 10, fontWeight: 600, color: darkMode ? '#94a3b8' : '#64748b' }}>{label}</span>
        <span style={{ fontSize: 11, fontWeight: 700, color }}>{value}</span>
      </div>
      <div style={{ height: 6, borderRadius: 3, background: darkMode ? '#334155' : '#f1f5f9', overflow: 'hidden' }}>
        <div style={{ height: '100%', borderRadius: 3, width: `${Math.min(pct, 100)}%`, background: color, transition: 'width 0.8s ease' }} />
      </div>
    </div>
  );
}

export default function PortfolioRiskPage({ data, metrics, darkMode }) {
  if (!data || !metrics) return null;

  const symbols         = data.symbols || [];
  const portfolio       = data.portfolio || {};
  const decision        = data.decision || {};
  const trust_score     = data.trust_score || data.trust?.trust_score || 0;
  const components      = data.components || data.trust?.components || {};
  const final_decision  = data.final_decision || {};
  const finance_metrics = data.finance_metrics || {};
  const risk_level      = data.risk_level || data.inputs?.risk_level || 'medium';
  const rebalancer      = data.rebalancer || null;

  const tickC  = darkMode ? '#475569' : '#94a3b8';
  const gridC  = darkMode ? '#1e293b' : '#f1f5f9';
  const titleC = darkMode ? '#f1f5f9' : '#1e293b';
  const subC   = darkMode ? '#64748b' : '#94a3b8';
  const valC   = darkMode ? '#e2e8f0' : '#1e293b';

  const pieData = useMemo(() => {
    return symbols.map(sym => ({
      name: sym,
      value: portfolio?.allocation?.[sym]?.weight || 0,
      dollar: portfolio?.allocation?.[sym]?.dollar_allocation || 0,
    })).filter(d => d.value > 0);
  }, [symbols, portfolio]);

  const trustData = useMemo(() => {
    if (!components || Object.keys(components).length === 0) return [];
    return [
      { name: 'Data Quality',      value: parseFloat(((components.data_quality || 0) * 100).toFixed(1)),      fill: '#10b981' },
      { name: 'Model Confidence',  value: parseFloat(((components.model_confidence || 0) * 100).toFixed(1)),  fill: '#3b82f6' },
      { name: 'Signal Consistency',value: parseFloat(((components.signal_consistency || 0) * 100).toFixed(1)),fill: '#f59e0b' },
    ];
  }, [components]);

  const riskReturnData = useMemo(() => {
    if (!finance_metrics || Object.keys(finance_metrics).length === 0) return [];
    return symbols.map(sym => ({
      symbol: sym,
      Risk:          parseFloat(((finance_metrics?.[sym]?.risk || 0) * 100).toFixed(4)),
      'Exp. Return': parseFloat(((finance_metrics?.[sym]?.expected_return || 0) * 100).toFixed(4)),
      'Sharpe Ratio':parseFloat((finance_metrics?.[sym]?.sharpe_ratio || 0).toFixed(4)),
    })).filter(d => d.Risk > 0 || d['Exp. Return'] !== 0);
  }, [symbols, finance_metrics]);

  const isBullDecision = final_decision?.status === 'INVEST' || final_decision?.status === 'FULL_INVEST' || final_decision?.status === 'PARTIAL_INVEST';
  const trustPct = (trust_score || 0) * 100;

  const actionStyle = (action) => {
    if (action === 'BUY' || action === 'FULL_INVEST') return { bg: '#d1fae5', color: '#065f46' };
    if (action === 'PARTIAL')                          return { bg: '#fef3c7', color: '#78350f' };
    return { bg: '#f1f5f9', color: '#64748b' };
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

      {/* ── Page Header ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontSize: 18, fontWeight: 800, color: titleC, margin: 0 }}>Portfolio Risk</h1>
          <p style={{ fontSize: 11, color: subC, margin: '3px 0 0' }}>
            Risk: <strong style={{ textTransform: 'capitalize', color: RISK_COLORS[risk_level] || '#94a3b8' }}>{risk_level}</strong>
            &nbsp;· Volatility: <strong style={{ color: '#f59e0b' }}>{((portfolio?.volatility || 0) * 100).toFixed(3)}%</strong>
          </p>
        </div>
        <span style={{
          padding: '8px 16px', borderRadius: 8, fontWeight: 800, fontSize: 13,
          background: isBullDecision ? '#d1fae5' : '#fee2e2',
          color: isBullDecision ? '#065f46' : '#7f1d1d',
          border: `1px solid ${isBullDecision ? '#6ee7b7' : '#fca5a5'}`,
        }}>
          {isBullDecision ? '✅' : '⛔'} {final_decision?.status?.replace(/_/g, ' ')} — {final_decision?.reason}
        </span>
      </div>

      {/* ── Row 1: Trust + Allocation Pie ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 12 }}>
        {/* Trust Score */}
        <Card darkMode={darkMode} title="Trust Score" subtitle="Composite AI pipeline reliability">
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ position: 'relative', width: 130, height: 130 }}>
              <RadialBarChart width={130} height={130} cx={65} cy={65} innerRadius={42} outerRadius={60}
                data={[{ name: 'Trust', value: trustPct, fill: trustPct > 75 ? '#10b981' : trustPct > 50 ? '#f59e0b' : '#ef4444' }]}
                startAngle={225} endAngle={-45}
              >
                <RadialBar dataKey="value" cornerRadius={6} background={{ fill: darkMode ? '#334155' : '#f1f5f9' }} />
              </RadialBarChart>
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ fontSize: 20, fontWeight: 800, color: trustPct > 75 ? '#10b981' : '#f59e0b' }}>{trust_score.toFixed(2)}</div>
                <div style={{ fontSize: 8, color: '#94a3b8', fontWeight: 600 }}>TRUST</div>
              </div>
            </div>
            <div style={{ width: '100%', marginTop: 6 }}>
              {trustData.map(d => (
                <ProgressBar key={d.name} darkMode={darkMode} label={d.name} value={`${d.value.toFixed(1)}%`} pct={d.value} color={d.fill} />
              ))}
            </div>
          </div>
        </Card>

        {/* Allocation Pie + Legend */}
        <Card darkMode={darkMode} title="Portfolio Allocation" subtitle="Weight distribution by symbol">
          <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <div style={{ flex: '0 0 180px' }}>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={72}
                    dataKey="value" paddingAngle={3} animationDuration={800}>
                    {pieData.map((entry, i) => (
                      <Cell key={entry.name} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val, name) => [`${(val * 100).toFixed(2)}%`, name]}
                    contentStyle={{ background: darkMode ? '#1e293b' : '#fff', border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}`, borderRadius: 8, fontSize: 11 }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            {/* Legend with overflow protection */}
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {pieData.map((d, i) => (
                <div key={d.name} style={{ overflow: 'hidden' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                    <div style={{ width: 8, height: 8, borderRadius: 2, flexShrink: 0, background: PIE_COLORS[i] }} />
                    <span style={{ fontSize: 12, fontWeight: 700, color: valC, whiteSpace: 'nowrap' }}>{d.name}</span>
                    <span style={{ fontSize: 13, fontWeight: 800, color: PIE_COLORS[i], marginLeft: 'auto' }}>{(d.value * 100).toFixed(1)}%</span>
                  </div>
                  <div style={{ fontSize: 10, color: subC, paddingLeft: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    ${d.dollar.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                  </div>
                </div>
              ))}
              <div style={{ borderTop: `1px solid ${darkMode ? '#334155' : '#f1f5f9'}`, paddingTop: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10 }}>
                  <span style={{ color: subC }}>Portfolio Vol.</span>
                  <span style={{ fontWeight: 700, color: '#f59e0b' }}>{((portfolio?.volatility || 0) * 100).toFixed(3)}%</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, marginTop: 3 }}>
                  <span style={{ color: subC }}>Exp. Return</span>
                  <span style={{ fontWeight: 700, color: '#10b981' }}>{((portfolio?.expected_return || 0) * 100).toFixed(4)}%</span>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* ── Row 2: Decision Cards + Rebalancer ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Card darkMode={darkMode} title="Decision Engine" subtitle="Per-symbol AI recommendations">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {symbols.map(sym => {
              const act = decision?.actions?.[sym];
              if (!act) return null;
              const astyl = actionStyle(act?.action);
              const conf = (act?.confidence || 0) * 100;
              return (
                <div key={sym} style={{
                  padding: '10px 12px', borderRadius: 8,
                  background: darkMode ? '#0f172a' : '#f8fafc',
                  border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}`,
                  borderLeft: `3px solid ${STOCK_COLORS[sym] || '#6366f1'}`,
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ fontSize: 13, fontWeight: 800, color: STOCK_COLORS[sym] }}>{sym}</span>
                    <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 8px', borderRadius: 4, background: astyl.bg, color: astyl.color }}>
                      {(act?.size || '').toUpperCase()} {act?.action?.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <ProgressBar darkMode={darkMode} label="Confidence" value={`${conf.toFixed(1)}%`} pct={conf} color={STOCK_COLORS[sym]} />
                  <div style={{ display: 'flex', gap: 8, fontSize: 10 }}>
                    <div style={{ flex: 1 }}>
                      <span style={{ color: subC }}>Weight: </span>
                      <span style={{ fontWeight: 700, color: valC }}>{((act?.reason?.weight || 0) * 100).toFixed(1)}%</span>
                    </div>
                    <div style={{ flex: 1 }}>
                      <span style={{ color: subC }}>Return: </span>
                      <span style={{ fontWeight: 700, color: '#10b981' }}>{((act?.reason?.expected_return || 0) * 100).toFixed(3)}%</span>
                    </div>
                  </div>
                </div>
              );
            })}

            {decision?.llm_explanation && (
              <div style={{
                padding: '8px 10px', borderRadius: 6,
                background: darkMode ? 'rgba(59,130,246,0.06)' : '#eff6ff',
                border: `1px solid ${darkMode ? 'rgba(59,130,246,0.15)' : '#bfdbfe'}`,
                fontSize: 10, color: subC, lineHeight: 1.5,
              }}>
                💬 {decision.llm_explanation}
              </div>
            )}
          </div>
        </Card>

        <RebalancerCard rebalancer={rebalancer} darkMode={darkMode} />
      </div>

      {/* ── Row 3: Risk vs Return (only if data exists) ── */}
      {riskReturnData.length > 0 && (
        <Card darkMode={darkMode} title="Risk vs Expected Return vs Sharpe" subtitle="Side-by-side comparison of key metrics per symbol">
          <div style={{ height: 200 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={riskReturnData} margin={{ top: 4, right: 4, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridC} vertical={false} />
                <XAxis dataKey="symbol" tick={{ fontSize: 10, fill: tickC }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 9, fill: tickC }} tickLine={false} axisLine={false} tickFormatter={v => `${v}%`} />
                <Tooltip
                  formatter={(val, name) => [name === 'Sharpe Ratio' ? val : `${val}%`, name]}
                  contentStyle={{ background: darkMode ? '#1e293b' : '#fff', border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}`, borderRadius: 8, fontSize: 11 }}
                />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Bar dataKey="Risk"         fill="#ef4444" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Exp. Return"  fill="#10b981" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Sharpe Ratio" fill="#3b82f6" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      {/* ══════════════════════════════════════════════════════
          NEW: Crash Resilience Test (crash_proof + crash_summary)
          ══════════════════════════════════════════════════════ */}
      {data.crash_proof && Object.keys(data.crash_proof).length > 0 && (() => {
        const crashes = data.crash_proof;
        const summary_c = data.crash_summary || {};
        const CRASH_LABELS = {
          covid_2020:          '🦠 COVID-19 (2020)',
          financial_crisis_2008:'🏦 Financial Crisis (2008)',
          dotcom_bust:          '💻 Dotcom Bust (2001)',
          tech_crash_2022:      '📉 Tech Crash (2022)',
        };
        const IMPACT_CFG = {
          LOW:       { bg: '#fef3c7', c: '#78350f', dot: '#f59e0b' },
          MEDIUM:    { bg: '#fee2e2', c: '#7f1d1d', dot: '#ef4444' },
          HIGH:      { bg: '#fef2f2', c: '#991b1b', dot: '#dc2626' },
          NO_IMPACT: { bg: '#f0fdf4', c: '#14532d', dot: '#22c55e' },
        };
        const barData = Object.entries(crashes).map(([key, v]) => ({
          name: CRASH_LABELS[key] || key,
          'With Rebalancer %': parseFloat(((v.rp_return || 0) * 100).toFixed(2)),
          'Without Rebalancer %': parseFloat(((v.nrp_return || 0) * 100).toFixed(2)),
          'Market Return %': parseFloat(((v.market_return || 0) * 100).toFixed(2)),
          improvement: v.improvement,
          impact: v.impact_level,
        }));

        return (
          <div>
            {/* Summary banner */}
            <div style={{
              display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 10, marginBottom: 12,
              padding: '12px 16px', borderRadius: 10,
              background: darkMode ? '#1e293b' : '#fff',
              border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}`,
            }}>
              <div>
                <div style={{ fontSize: 9, color: subC, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 3 }}>🛡️ Crash Resilience</div>
                <div style={{ fontSize: 13, fontWeight: 800, color: titleC }}>Stress Test</div>
                <div style={{ fontSize: 9, color: subC }}>4 historical crash scenarios</div>
              </div>
              <div>
                <div style={{ fontSize: 9, color: subC, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 3 }}>Best Case</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#10b981' }}>{CRASH_LABELS[summary_c.best_case] || summary_c.best_case || '—'}</div>
                <div style={{ fontSize: 9, color: '#10b981' }}>+{((summary_c.max_improvement || 0) * 100).toFixed(2)}% improvement</div>
              </div>
              <div>
                <div style={{ fontSize: 9, color: subC, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 3 }}>Worst Case</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#ef4444' }}>{CRASH_LABELS[summary_c.worst_case] || summary_c.worst_case || '—'}</div>
              </div>
              <div>
                <div style={{ fontSize: 9, color: subC, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 3 }}>Avg Improvement</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: (summary_c.avg_improvement || 0) >= 0 ? '#10b981' : '#ef4444' }}>
                  +{((summary_c.avg_improvement || 0) * 100).toFixed(2)}%
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {/* Chart */}
              <Card darkMode={darkMode} title="Crash Return Comparison" subtitle="Rebalanced vs Market vs No-Rebalancer return during each crash">
                <div style={{ height: 200 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={barData} layout="vertical" margin={{ top: 4, right: 16, left: 120, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridC} horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 8, fill: tickC }} tickLine={false} axisLine={false} tickFormatter={v => `${v}%`} />
                      <YAxis type="category" dataKey="name" tick={{ fontSize: 9, fill: tickC }} tickLine={false} axisLine={false} width={115} />
                      <ReferenceLine x={0} stroke={darkMode ? '#475569' : '#cbd5e1'} />
                      <Tooltip formatter={(v, n) => [`${v.toFixed(2)}%`, n]}
                        contentStyle={{ background: darkMode ? '#1e293b' : '#fff', border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}`, borderRadius: 8, fontSize: 10 }} />
                      <Legend wrapperStyle={{ fontSize: 10 }} />
                      <Bar dataKey="With Rebalancer %"    fill="#10b981" radius={[0, 4, 4, 0]} />
                      <Bar dataKey="Without Rebalancer %" fill="#ef4444" radius={[0, 4, 4, 0]} />
                      <Bar dataKey="Market Return %"      fill="#94a3b8" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              {/* Insight cards */}
              <Card darkMode={darkMode} title="Crash Insights" subtitle="Per-scenario impact assessment">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {Object.entries(crashes).map(([key, v]) => {
                    const ic = IMPACT_CFG[v.impact_level] || IMPACT_CFG.LOW;
                    return (
                      <div key={key} style={{
                        padding: '8px 10px', borderRadius: 8,
                        background: darkMode ? '#0f172a' : '#f8fafc',
                        border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}`,
                        borderLeft: `3px solid ${ic.dot}`,
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                          <span style={{ fontSize: 11, fontWeight: 700, color: titleC }}>{CRASH_LABELS[key] || key}</span>
                          <span style={{ fontSize: 8, fontWeight: 700, padding: '1px 7px', borderRadius: 4, background: ic.bg, color: ic.c }}>
                            {v.impact_level}
                          </span>
                        </div>
                        <div style={{ fontSize: 9, color: subC, lineHeight: 1.4 }}>{v.insight}</div>
                        {v.excluded_symbols?.length > 0 && (
                          <div style={{ fontSize: 8, color: '#f59e0b', marginTop: 3 }}>
                            ⚠ Excluded: {v.excluded_symbols.join(', ')}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>
          </div>
        );
      })()}

      {/* ══════════════════════════════════════════════════════
          NEW: Alternatives (alternatives + alternatives_reason)
          ══════════════════════════════════════════════════════ */}
      {data.alternatives && Object.keys(data.alternatives).length > 0 && (
        <Card darkMode={darkMode} title="🔀 Alternative Assets" subtitle="AI-suggested substitutes based on similar return-volatility profile">
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(symbols.length, 3)}, 1fr)`, gap: 10 }}>
            {Object.entries(data.alternatives).map(([sym, alts]) => (
              <div key={sym} style={{
                padding: '10px 12px', borderRadius: 8,
                background: darkMode ? '#0f172a' : '#f8fafc',
                border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}`,
                borderTop: `3px solid ${STOCK_COLORS[sym] || '#6366f1'}`,
              }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: STOCK_COLORS[sym] || '#6366f1', marginBottom: 6 }}>
                  {sym} <span style={{ fontSize: 9, color: subC, fontWeight: 400 }}>→ alternatives</span>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                  {(alts || []).map(alt => (
                    <span key={alt} style={{
                      fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 6,
                      background: darkMode ? '#334155' : '#e2e8f0',
                      color: darkMode ? '#e2e8f0' : '#1e293b',
                      border: `1px solid ${darkMode ? '#475569' : '#cbd5e1'}`,
                    }}>{alt}</span>
                  ))}
                </div>
                <div style={{ fontSize: 9, color: subC, lineHeight: 1.4 }}>
                  {data.alternatives_reason?.[sym] || ''}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* ══════════════════════════════════════════════════════
          NEW: Final Decision (final_decision)
          ══════════════════════════════════════════════════════ */}
      {data.final_decision?.adjusted_allocation && (() => {
        const fd      = data.final_decision;
        const adjAlloc = fd.adjusted_allocation || {};
        const fdSyms  = Object.keys(adjAlloc);
        const totalAlloc = fdSyms.reduce((s, sym) => s + (adjAlloc[sym]?.dollar_allocation || 0), 0);
        const STATUS_C = {
          PARTIAL_INVEST: { bg: '#fef3c7', c: '#78350f', dot: '#f59e0b', label: 'Selective Allocation' },
          FULL_INVEST:    { bg: '#d1fae5', c: '#065f46', dot: '#10b981', label: 'Full Investment' },
          NO_ACTION:      { bg: '#f1f5f9', c: '#475569', dot: '#94a3b8', label: 'No Action' },
        };
        const sc = STATUS_C[fd.status] || STATUS_C.NO_ACTION;
        return (
          <Card darkMode={darkMode} title="✅ Final Decision" subtitle="Trust-adjusted final allocation from AI pipeline">
            <div style={{ display: 'flex', gap: 12, alignItems: 'stretch' }}>
              {/* Status + reason */}
              <div style={{ flex: '0 0 260px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{
                  padding: '10px 12px', borderRadius: 8,
                  background: darkMode ? sc.bg + '22' : sc.bg,
                  border: `1px solid ${sc.dot}44`,
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: sc.dot }} />
                    <span style={{ fontSize: 12, fontWeight: 800, color: sc.c }}>{sc.label}</span>
                  </div>
                  <div style={{ fontSize: 9, color: subC, lineHeight: 1.5 }}>{fd.reason}</div>
                </div>
                <div style={{ padding: '8px 12px', borderRadius: 8,
                  background: darkMode ? '#0f172a' : '#f8fafc',
                  border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}` }}>
                  <div style={{ fontSize: 9, color: subC, textTransform: 'uppercase', marginBottom: 2 }}>Trust Score</div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#10b981' }}>{(fd.trust_score || 0).toFixed(3)}</div>
                </div>
              </div>
              {/* Adjusted allocation bars */}
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {fdSyms.map(sym => {
                  const a = adjAlloc[sym] || {};
                  const wPct = (a.weight || 0) * 100;
                  const col = STOCK_COLORS[sym] || '#6366f1';
                  return (
                    <div key={sym} style={{
                      padding: '8px 12px', borderRadius: 8,
                      background: darkMode ? '#0f172a' : '#f8fafc',
                      border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}`,
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                        <span style={{ fontSize: 12, fontWeight: 800, color: col }}>{sym}</span>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          <span style={{ fontSize: 11, fontWeight: 700, color: titleC }}>{wPct.toFixed(1)}%</span>
                          <span style={{ fontSize: 10, fontWeight: 700, color: '#10b981' }}>
                            ${(a.dollar_allocation || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })}
                          </span>
                          <span style={{ fontSize: 9, color: (a.predicted_return || 0) >= 0 ? '#10b981' : '#ef4444' }}>
                            {(a.predicted_return || 0) >= 0 ? '+' : ''}{((a.predicted_return || 0) * 100).toFixed(4)}%
                          </span>
                        </div>
                      </div>
                      <div style={{ height: 6, borderRadius: 3, background: darkMode ? '#334155' : '#f1f5f9' }}>
                        <div style={{ height: '100%', borderRadius: 3, width: `${Math.min(wPct, 100)}%`, background: col, transition: 'width 0.8s ease' }} />
                      </div>
                      <div style={{ fontSize: 8, color: subC, marginTop: 3, lineHeight: 1.3 }}>{a.reasoning?.split('->')[1]?.trim() || ''}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>
        );
      })()}

    </div>
  );
}

