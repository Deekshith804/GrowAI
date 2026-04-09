import React, { useMemo } from 'react';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, RadarChart, Radar,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis, ReferenceLine,
} from 'recharts';
import { buildChartData } from '../utils/calculations';

const STOCK_COLORS = { AAPL: '#3b82f6', GOOG: '#22c55e', MSFT: '#a855f7', AMZN: '#f59e0b' };

/* ── Shared card wrapper ── */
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

/* ── Metric pill ── */
function MetricBadge({ label, value, color, darkMode }) {
  return (
    <div style={{
      background: darkMode ? '#0f172a' : '#f8fafc',
      border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}`,
      borderRadius: 10, padding: '10px 14px', flex: 1,
    }}>
      <div style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#94a3b8', marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 18, fontWeight: 700, color: color || (darkMode ? '#f1f5f9' : '#1e293b') }}>{value}</div>
    </div>
  );
}

/* ── Trend Badge ── */
function TrendBadge({ trend }) {
  const cfg = {
    bullish: { bg: '#d1fae5', text: '#065f46', label: '↑ Bullish' },
    bearish: { bg: '#fee2e2', text: '#7f1d1d', label: '↓ Bearish' },
    neutral: { bg: '#fef3c7', text: '#78350f', label: '→ Neutral' },
  }[trend?.toLowerCase()] || { bg: '#f1f5f9', text: '#64748b', label: trend };
  return (
    <span style={{ padding: '3px 10px', borderRadius: 6, fontSize: 11, fontWeight: 700, background: cfg.bg, color: cfg.text }}>
      {cfg.label}
    </span>
  );
}

/* styled tooltip */
const CustomTooltip = ({ active, payload, label, darkMode }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: darkMode ? '#1e293b' : '#fff', border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}`, borderRadius: 10, padding: '10px 14px', fontSize: 12 }}>
      <div style={{ fontWeight: 600, color: darkMode ? '#94a3b8' : '#64748b', marginBottom: 6 }}>{label}</div>
      {payload.map(e => (
        <div key={e.dataKey} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: e.color }} />
          <span style={{ color: darkMode ? '#94a3b8' : '#64748b' }}>{e.dataKey}:</span>
          <span style={{ fontWeight: 700, color: darkMode ? '#f1f5f9' : '#1e293b' }}>
            {typeof e.value === 'number' ? (e.dataKey?.includes('%') || e.name?.includes('%') ? `${(e.value * 100).toFixed(3)}%` : e.value.toFixed ? e.value.toFixed(2) : e.value) : e.value}
          </span>
        </div>
      ))}
    </div>
  );
};

export default function MarketAnalysisPage({ data, metrics, filteredData, darkMode }) {
  if (!data || !metrics) return null;

  const symbols = data.symbols || [];
  const eda = data.eda || data.summary_stats || {};
  const summary_stats = data.summary_stats || {};
  const predictions = data.predictions || {};
  // confidence: legacy = data.confidence[sym] (0-100), new = data.portfolio.allocation[sym].confidence (0-1)
  const confidenceMap = {};
  symbols.forEach(sym => {
    if (data.confidence?.[sym] != null) confidenceMap[sym] = data.confidence[sym];
    else if (data.portfolio?.allocation?.[sym]?.confidence != null) confidenceMap[sym] = data.portfolio.allocation[sym].confidence * 100;
    else confidenceMap[sym] = 0;
  });
  const backtest = data.backtest || {};
  const finance_metrics = data.finance_metrics || {};
  const summary = data.summary || { top_asset: data.top_asset, worst_asset: data.worst_asset, most_accurate_asset: data.most_accurate_asset, least_accurate_asset: data.least_accurate_asset };
  const llm_explanation = data.llm_explanation || data.decision?.llm_explanation || '';
  const prediction_accuracy = data.prediction_accuracy || {};
  const prediction_summary = data.prediction_summary || {};

  const tickC = darkMode ? '#475569' : '#94a3b8';
  const gridC = darkMode ? '#1e293b' : '#f1f5f9';
  const titleC = darkMode ? '#f1f5f9' : '#1e293b';
  const subC   = darkMode ? '#64748b' : '#94a3b8';

  /* ── Price chart data (sample for performance) ── */
  const chartData = useMemo(() => {
    const d = buildChartData(filteredData);
    if (d.length <= 80) return d;
    const step = Math.floor(d.length / 80);
    return d.filter((_, i) => i % step === 0 || i === d.length - 1);
  }, [filteredData]);

  /* ── Returns over time per symbol (computed from Close prices) ── */
  const returnsData = useMemo(() => {
    if (!filteredData?.symbols) return [];
    const sym0 = filteredData.symbols[0];
    const d0   = filteredData.data?.[sym0];
    if (!d0?.Date || !d0?.Close) return [];
    const dates = d0.Date;
    const step  = Math.max(1, Math.floor(dates.length / 60));
    const points = [];
    for (let idx = 0; idx < dates.length; idx += step) {
      if (idx === 0) continue; // need previous for diff
      const point = {
        date: new Date(dates[idx]).toLocaleDateString('en-GB', { month: 'short', day: 'numeric' })
      };
      filteredData.symbols.forEach(sym => {
        const closes = filteredData.data?.[sym]?.Close;
        if (closes && closes[idx] != null && closes[idx - step] != null && closes[idx - step] !== 0) {
          point[sym] = parseFloat(((closes[idx] - closes[idx - step]) / closes[idx - step] * 100).toFixed(3));
        } else {
          point[sym] = null;
        }
      });
      points.push(point);
    }
    return points;
  }, [filteredData]);

  /* ── Backtest comparison bar data ── */
  const backtestData = useMemo(() => {
    if (!backtest) return [];
    return symbols.map(sym => ({
      symbol: sym,
      'Predicted Return': parseFloat(((backtest[sym]?.predicted_return || 0) * 100).toFixed(4)),
      'Actual (1D)':      parseFloat(((backtest[sym]?.actual_recent_return || 0) * 100).toFixed(4)),
      'Actual (5D)':      parseFloat(((backtest[sym]?.actual_5d_return || 0) * 100).toFixed(4)),
    }));
  }, [backtest, symbols]);

  /* ── Finance metrics radar ── */
  const radarData = useMemo(() => {
    if (!finance_metrics) return [];
    const allKeys = ['expected_return', 'risk', 'sharpe_ratio'];
    const labels  = ['Exp. Return', 'Risk', 'Sharpe Ratio'];
    return labels.map((label, li) => {
      const row = { metric: label };
      symbols.forEach(sym => {
        const raw = finance_metrics[sym]?.[allKeys[li]] || 0;
        row[sym] = parseFloat(Math.abs(raw * 100).toFixed(4));
      });
      return row;
    });
  }, [finance_metrics, symbols]);

  /* ── EDA summary bar ── */
  const edaBarData = useMemo(() => {
    if (!eda) return [];
    return symbols.map(sym => ({
      symbol: sym,
      'Mean Return %': parseFloat(((eda[sym]?.mean_return || 0) * 100).toFixed(4)),
      'Volatility %':  parseFloat(((eda[sym]?.volatility || 0) * 100).toFixed(4)),
      'Max Return %':  parseFloat(((eda[sym]?.max_return || 0) * 100).toFixed(4)),
    }));
  }, [eda, symbols]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

      {/* ── Page Header ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 800, color: titleC, margin: 0 }}>Market Analysis</h1>
          <p style={{ fontSize: 12, color: subC, margin: '4px 0 0' }}>
            Powered by {(data.llm_model || data.decision?.llm_model || 'AI').toUpperCase()} model · {symbols.join(' vs ')} · {(data.duration || data.inputs?.duration || '').toUpperCase()} Horizon
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {summary?.top_asset && (
            <>
              <div style={{ padding: '6px 14px', borderRadius: 8, background: '#d1fae5', color: '#065f46', fontSize: 11, fontWeight: 700 }}>
                🏆 Top: {summary.top_asset}
              </div>
              <div style={{ padding: '6px 14px', borderRadius: 8, background: '#fee2e2', color: '#7f1d1d', fontSize: 11, fontWeight: 700 }}>
                ⚠ Worst: {summary.worst_asset}
              </div>
            </>
          )}
        </div>
      </div>

      {/* ── EDA Metric Cards per Symbol ── */}
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${symbols.length}, 1fr)`, gap: 14 }}>
        {symbols.map(sym => {
          const e  = eda?.[sym] || {};
          const fm = finance_metrics?.[sym] || {};
          const conf = confidenceMap[sym] || 0;
          const isBull = e.trend === 'bullish';
          return (
            <Card key={sym} darkMode={darkMode} style={{ borderTop: `3px solid ${STOCK_COLORS[sym] || '#6366f1'}` }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                <div style={{ fontSize: 16, fontWeight: 800, color: STOCK_COLORS[sym] || '#6366f1' }}>{sym}</div>
                <TrendBadge trend={e.trend} />
              </div>
              <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
                <MetricBadge darkMode={darkMode} label="Mean Return"  value={`${((e.mean_return || 0) * 100).toFixed(4)}%`} color={(e.mean_return || 0) >= 0 ? '#10b981' : '#ef4444'} />
                <MetricBadge darkMode={darkMode} label="Volatility"   value={`${((e.volatility || 0) * 100).toFixed(2)}%`} color="#f59e0b" />
              </div>
              <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
                <MetricBadge darkMode={darkMode} label="Max Return"   value={`+${((e.max_return || 0) * 100).toFixed(2)}%`} color="#10b981" />
                <MetricBadge darkMode={darkMode} label="Min Return"   value={`${((e.min_return || 0) * 100).toFixed(2)}%`}  color="#ef4444" />
              </div>
              {/* Confidence bar */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                  <span style={{ fontSize: 10, fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Model Confidence</span>
                  <span style={{ fontSize: 11, fontWeight: 700, color: STOCK_COLORS[sym] }}>{conf.toFixed(1)}%</span>
                </div>
                <div style={{ height: 6, borderRadius: 4, background: darkMode ? '#334155' : '#f1f5f9', overflow: 'hidden' }}>
                  <div style={{ height: '100%', borderRadius: 4, width: `${conf}%`, background: STOCK_COLORS[sym], transition: 'width 0.8s ease' }} />
                </div>
              </div>
              {/* Finance metrics footer — only show if data exists */}
              {(fm.expected_return != null || fm.risk != null) && (
              <div style={{ display: 'flex', gap: 10, marginTop: 12, paddingTop: 12, borderTop: `1px solid ${darkMode ? '#334155' : '#f1f5f9'}` }}>
                {[
                  { l: 'Exp. Return', v: `${((fm.expected_return || 0) * 100).toFixed(4)}%`, c: '#10b981' },
                  { l: 'Risk',        v: `${((fm.risk || 0) * 100).toFixed(3)}%`,             c: '#f59e0b' },
                  { l: 'Sharpe',      v: (fm.sharpe_ratio || 0).toFixed(4),                   c: '#3b82f6' },
                ].map(({ l, v, c }) => (
                  <div key={l} style={{ flex: 1, textAlign: 'center' }}>
                    <div style={{ fontSize: 9, color: '#94a3b8', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{l}</div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: c, marginTop: 2 }}>{v}</div>
                  </div>
                ))}
              </div>
              )}
            </Card>
          );
        })}
      </div>

      {/* ── Closing Price Trend + Returns ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 14 }}>
        {/* Price trend */}
        <Card darkMode={darkMode} title="Closing Price Trends" subtitle="Historical close prices from output.json">
          <div style={{ height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 4, right: 4, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridC} />
                <XAxis dataKey="date" tick={{ fontSize: 9, fill: tickC }} tickLine={false} axisLine={false} interval={Math.floor(chartData.length / 5)} />
                <YAxis tick={{ fontSize: 9, fill: tickC }} tickLine={false} axisLine={false} tickFormatter={v => `$${v}`} domain={['auto','auto']} />
                <Tooltip content={<CustomTooltip darkMode={darkMode} />} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {symbols.map(sym => (
                  <Line key={sym} type="monotone" dataKey={sym} stroke={STOCK_COLORS[sym] || '#6366f1'} strokeWidth={2} dot={false} animationDuration={700} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Daily Returns */}
        <Card darkMode={darkMode} title="Daily Returns (%)" subtitle="Return distribution over time">
          <div style={{ height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={returnsData} margin={{ top: 4, right: 4, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridC} />
                <XAxis dataKey="date" tick={{ fontSize: 9, fill: tickC }} tickLine={false} axisLine={false} interval={Math.floor(returnsData.length / 5)} />
                <YAxis tick={{ fontSize: 9, fill: tickC }} tickLine={false} axisLine={false} tickFormatter={v => `${v}%`} />
                <ReferenceLine y={0} stroke={darkMode ? '#475569' : '#cbd5e1'} strokeDasharray="4 2" />
                <Tooltip content={<CustomTooltip darkMode={darkMode} />} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {symbols.map(sym => (
                  <Line key={sym} type="monotone" dataKey={sym} stroke={STOCK_COLORS[sym] || '#6366f1'} strokeWidth={1.5} dot={false} animationDuration={700} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* ── EDA Summary + Prediction Accuracy ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        {/* EDA summary */}
        <Card darkMode={darkMode} title="EDA Summary" subtitle="Mean return, volatility & max return per symbol">
          <div style={{ height: 200 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={edaBarData} margin={{ top: 4, right: 4, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridC} vertical={false} />
                <XAxis dataKey="symbol" tick={{ fontSize: 10, fill: tickC }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 9, fill: tickC }} tickLine={false} axisLine={false} tickFormatter={v => `${v}%`} />
                <Tooltip content={<CustomTooltip darkMode={darkMode} />} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Mean Return %" fill="#3b82f6" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Volatility %"  fill="#f59e0b" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Max Return %"  fill="#10b981" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Prediction accuracy & LLM insight */}
        <Card darkMode={darkMode} title="Prediction Accuracy & AI Insights" subtitle="Model accuracy score and LLM analysis">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {symbols.map(sym => {
              const rawAcc = prediction_accuracy?.[sym] || 0;
              const acc = rawAcc <= 1 ? rawAcc * 100 : rawAcc;
              const isMostAcc = summary?.most_accurate_asset === sym;
              return (
                <div key={sym}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 12, fontWeight: 700, color: STOCK_COLORS[sym] }}>{sym}</span>
                      {isMostAcc && <span style={{ fontSize: 9, background: '#d1fae5', color: '#065f46', padding: '1px 7px', borderRadius: 6, fontWeight: 700 }}>Most Accurate</span>}
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 700, color: darkMode ? '#f1f5f9' : '#1e293b' }}>
                      {acc > 100 ? '>100%' : `${acc.toFixed(1)}%`}
                    </span>
                  </div>
                  <div style={{ height: 8, borderRadius: 4, background: darkMode ? '#334155' : '#f1f5f9', overflow: 'hidden' }}>
                    <div style={{ height: '100%', borderRadius: 4, width: `${Math.min(acc, 100)}%`, background: STOCK_COLORS[sym], transition: 'width 0.9s ease' }} />
                  </div>
                </div>
              );
            })}

            {llm_explanation && (
              <div style={{
                marginTop: 4, padding: '10px 12px', borderRadius: 8,
                background: darkMode ? 'rgba(59,130,246,0.08)' : '#eff6ff',
                border: `1px solid ${darkMode ? 'rgba(59,130,246,0.2)' : '#bfdbfe'}`,
              }}>
                <div style={{ fontSize: 9, fontWeight: 700, color: '#3b82f6', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
                  💬 AI LLM Analysis
                </div>
                <div style={{ fontSize: 11, color: darkMode ? '#94a3b8' : '#475569', lineHeight: 1.5 }}>
                  {llm_explanation}
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* ═══════════════════════════════════════════════════════════
          NEW: Market Statistics (summary_stats)
          ═══════════════════════════════════════════════════════════ */}
      {summary_stats && Object.keys(summary_stats).length > 0 && (() => {
        const statSymbols = Object.keys(summary_stats);
        const barData = statSymbols.map(sym => ({
          sym,
          'Mean Return %':  parseFloat(((summary_stats[sym]?.mean_return || 0) * 100).toFixed(4)),
          'Volatility %':   parseFloat(((summary_stats[sym]?.volatility   || 0) * 100).toFixed(4)),
          'Max Return %':   parseFloat(((summary_stats[sym]?.max_return   || 0) * 100).toFixed(4)),
          'Min Return %':   parseFloat(((summary_stats[sym]?.min_return   || 0) * 100).toFixed(4)),
        }));
        const subC = darkMode ? '#94a3b8' : '#64748b';
        const gridC = darkMode ? '#1e293b' : '#f1f5f9';
        const tickC = darkMode ? '#475569' : '#94a3b8';
        return (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            {/* Bar chart */}
            <Card darkMode={darkMode} title="Market Statistics" subtitle="Historical summary stats per symbol from pipeline">
              <div style={{ height: 200 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData} margin={{ top: 4, right: 4, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridC} vertical={false} />
                    <XAxis dataKey="sym" tick={{ fontSize: 10, fill: tickC }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 8, fill: tickC }} tickLine={false} axisLine={false} tickFormatter={v => `${v}%`} />
                    <ReferenceLine y={0} stroke={darkMode ? '#475569' : '#cbd5e1'} />
                    <Tooltip formatter={(v, n) => [`${v.toFixed(4)}%`, n]}
                      contentStyle={{ background: darkMode ? '#1e293b' : '#fff', border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}`, borderRadius: 8, fontSize: 11 }} />
                    <Legend wrapperStyle={{ fontSize: 10 }} />
                    <Bar dataKey="Mean Return %"  fill="#10b981" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="Volatility %"   fill="#f59e0b" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="Max Return %"   fill="#3b82f6" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="Min Return %"   fill="#ef4444" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* Trend cards */}
            <Card darkMode={darkMode} title="Symbol Trend & Predictions" subtitle="AI trend signal + predicted return per symbol">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {statSymbols.map(sym => {
                  const s   = summary_stats[sym] || {};
                  const pr  = (predictions?.[sym]?.predicted_return || 0) * 100;
                  const col = STOCK_COLORS[sym] || '#6366f1';
                  const subColor = darkMode ? '#64748b' : '#94a3b8';
                  const valColor = darkMode ? '#e2e8f0' : '#1e293b';
                  return (
                    <div key={sym} style={{
                      padding: '10px 12px', borderRadius: 8,
                      background: darkMode ? '#0f172a' : '#f8fafc',
                      border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}`,
                      borderLeft: `3px solid ${col}`,
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <span style={{ fontSize: 13, fontWeight: 800, color: col }}>{sym}</span>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <TrendBadge trend={s.trend} />
                          <span style={{ fontSize: 10, fontWeight: 700, padding: '3px 8px', borderRadius: 6,
                            background: pr >= 0 ? '#d1fae5' : '#fee2e2',
                            color:      pr >= 0 ? '#065f46' : '#7f1d1d' }}>
                            Pred: {pr >= 0 ? '+' : ''}{pr.toFixed(4)}%
                          </span>
                        </div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 6 }}>
                        {[
                          { label: 'Mean Ret', val: `${((s.mean_return || 0) * 100).toFixed(4)}%`, color: (s.mean_return || 0) >= 0 ? '#10b981' : '#ef4444' },
                          { label: 'Volatility', val: `${((s.volatility || 0) * 100).toFixed(3)}%`, color: '#f59e0b' },
                          { label: 'Max', val: `+${((s.max_return || 0) * 100).toFixed(3)}%`, color: '#10b981' },
                          { label: 'Min', val: `${((s.min_return || 0) * 100).toFixed(3)}%`, color: '#ef4444' },
                        ].map(m => (
                          <div key={m.label} style={{ textAlign: 'center' }}>
                            <div style={{ fontSize: 8, color: subColor, textTransform: 'uppercase', marginBottom: 2 }}>{m.label}</div>
                            <div style={{ fontSize: 10, fontWeight: 700, color: m.color }}>{m.val}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        );
      })()}
    </div>
  );
}

