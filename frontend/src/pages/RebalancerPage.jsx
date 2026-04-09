import React, { useState, useEffect, useMemo } from 'react';
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, ReferenceLine, Cell,
} from 'recharts';

/* ─────────────────────────────────────────────────────────── */
const STOCK_C = { AAPL: '#3b82f6', MSFT: '#a855f7', GOOG: '#22c55e', AMZN: '#f59e0b' };
const STATUS_STYLE = {
  REBALANCE:   { bg: '#fee2e2', c: '#7f1d1d', dot: '#ef4444' },
  HOLD:        { bg: '#fef3c7', c: '#78350f', dot: '#f59e0b' },
  NO_ACTION:   { bg: '#f0fdf4', c: '#14532d', dot: '#10b981' },
  INITIALIZED: { bg: '#eff6ff', c: '#1e3a8a', dot: '#3b82f6' },
};

function Card({ title, subtitle, children, darkMode, accent, style = {} }) {
  return (
    <div style={{
      background: darkMode ? '#1e293b' : '#ffffff',
      border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}`,
      borderTop: accent ? `3px solid ${accent}` : undefined,
      borderRadius: 10, padding: '14px 16px', overflow: 'hidden',
      ...style,
    }}>
      {title && (
        <div style={{ marginBottom: 10 }}>
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: darkMode ? '#64748b' : '#94a3b8' }}>{title}</div>
          {subtitle && <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 1 }}>{subtitle}</div>}
        </div>
      )}
      {children}
    </div>
  );
}

const TT = ({ active, payload, label, darkMode, fmt }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: darkMode ? '#1e293b' : '#fff', border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}`, borderRadius: 8, padding: '8px 12px', fontSize: 11 }}>
      <div style={{ fontWeight: 600, color: '#94a3b8', marginBottom: 4 }}>{label}</div>
      {payload.map(e => (
        <div key={e.dataKey} style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 2 }}>
          <div style={{ width: 7, height: 7, borderRadius: '50%', background: e.color || e.fill }} />
          <span style={{ color: darkMode ? '#94a3b8' : '#64748b' }}>{e.name}:</span>
          <span style={{ fontWeight: 700, color: darkMode ? '#f1f5f9' : '#1e293b' }}>
            {fmt ? fmt(e.value, e.name) : (typeof e.value === 'number' ? e.value.toFixed(4) : e.value)}
          </span>
        </div>
      ))}
    </div>
  );
};

export default function RebalancerPage({ darkMode }) {
  const [rebData, setRebData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  useEffect(() => {
    setLoading(true);
    fetch('/api/rebalancer')
      .then(r => r.ok ? r.json() : Promise.reject(r.statusText))
      .then(d => { setRebData(d); setLoading(false); })
      .catch(e => { setError(String(e)); setLoading(false); });
  }, []);

  const subC  = darkMode ? '#64748b' : '#94a3b8';
  const valC  = darkMode ? '#e2e8f0' : '#1e293b';
  const gridC = darkMode ? '#1e293b' : '#f1f5f9';
  const tickC = darkMode ? '#475569' : '#94a3b8';

  // ── All useMemo hooks MUST come before any conditional return ──
  const safeSymbols   = rebData?.symbols || [];
  const safePositions = rebData?.positions || {};
  const safeDiag      = rebData?.rebalancer?.drift_diagnostics || {};
  const safeDriftTL   = rebData?.drift_timeline || [];
  const safeDriftThr  = rebData?.drift_threshold || 0.08;
  const threshPct     = safeDriftThr * 100;

  const weightBarData = useMemo(() =>
    safeSymbols.map(sym => ({
      sym,
      Target:  parseFloat(((safePositions[sym]?.target_weight || 0) * 100).toFixed(2)),
      Current: parseFloat(((safePositions[sym]?.current_weight || 0) * 100).toFixed(2)),
    }))
  , [safeSymbols, safePositions]);

  const driftBarData = useMemo(() =>
    safeSymbols.map(sym => {
      const d  = safeDiag[sym] || {};
      return {
        sym,
        drift:     parseFloat(((d.drift || 0) * 100).toFixed(2)),
        abs:       parseFloat(((d.abs_drift || 0) * 100).toFixed(2)),
        threshold: threshPct,
      };
    })
  , [safeSymbols, safeDiag, threshPct]);

  const pnlData = useMemo(() =>
    safeSymbols.map(sym => ({
      sym,
      'P&L ($)': parseFloat((safePositions[sym]?.pnl || 0).toFixed(2)),
      'P&L (%)': parseFloat((safePositions[sym]?.pnl_pct || 0).toFixed(3)),
    }))
  , [safeSymbols, safePositions]);

  const priceHistData = useMemo(() => {
    if (!safeSymbols.length) return [];
    const len = Math.max(...safeSymbols.map(s => (safePositions[s]?.price_history?.length || 0)));
    return Array.from({ length: len }, (_, i) => {
      const pt = { date: '' };
      safeSymbols.forEach(sym => {
        const ph = safePositions[sym]?.price_history || [];
        const dh = safePositions[sym]?.date_history  || [];
        if (i < ph.length) {
          pt[sym] = ph[i];
          if (!pt.date && dh[i]) pt.date = dh[i].slice(0, 10);
        }
      });
      return pt;
    }).filter(p => p.date);
  }, [safeSymbols, safePositions]);

  // ── Now safe to do conditional returns ──
  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300 }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: 36, height: 36, margin: '0 auto 12px', border: '3px solid #bfdbfe', borderTopColor: '#3b82f6', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <div style={{ fontSize: 12, color: subC }}>Loading Rebalancer Agent Data…</div>
      </div>
      <style>{`@keyframes spin { to { transform:rotate(360deg); } }`}</style>
    </div>
  );

  if (error || !rebData) return (
    <div style={{ padding: 40, textAlign: 'center', color: '#ef4444', fontSize: 13 }}>
      ⚠️ {error || 'Run an analysis first to see rebalancer data.'}
    </div>
  );

  const { rebalancer, positions, total_current_value, investment_amount,
          risk_level, drift_threshold, drift_timeline, symbols } = rebData;
  const status      = rebalancer?.status || 'NO_ACTION';
  const actions     = rebalancer?.actions || {};
  const diagnostics = rebalancer?.drift_diagnostics || {};
  const ss          = STATUS_STYLE[status] || STATUS_STYLE.NO_ACTION;
  const totalPnL    = Object.values(positions).reduce((s, p) => s + (p.pnl || 0), 0);
  const totalPnLPct = investment_amount > 0 ? (totalPnL / investment_amount * 100) : 0;


  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

      {/* ─── Page header ─── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontSize: 18, fontWeight: 800, color: valC, margin: 0 }}>⚖️ Rebalancer Agent</h1>
          <p style={{ fontSize: 11, color: subC, margin: '3px 0 0' }}>
            AI-driven portfolio drift engine · Risk: <strong style={{ textTransform: 'capitalize', color: STOCK_C.AAPL }}>{risk_level}</strong>
            &nbsp;· Threshold: <strong style={{ color: '#f59e0b' }}>{threshPct.toFixed(1)}%</strong>
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <span style={{ fontSize: 11, fontWeight: 700, padding: '6px 16px', borderRadius: 8, background: ss.bg, color: ss.c, border: `1px solid ${ss.dot}22` }}>
            <span style={{ display: 'inline-block', width: 7, height: 7, borderRadius: '50%', background: ss.dot, marginRight: 6 }} />
            {status.replace(/_/g, ' ')}
          </span>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 9, color: subC, textTransform: 'uppercase' }}>Portfolio P&L</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: totalPnL >= 0 ? '#10b981' : '#ef4444' }}>
              {totalPnL >= 0 ? '+' : ''}${Math.abs(totalPnL).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              <span style={{ fontSize: 11, marginLeft: 4 }}>({totalPnLPct >= 0 ? '+' : ''}{totalPnLPct.toFixed(2)}%)</span>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Row 1: KPI strip ─── */}
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${symbols.length + 2}, 1fr)`, gap: 10 }}>
        <Card darkMode={darkMode} accent="#6366f1">
          <div style={{ fontSize: 9, color: subC, textTransform: 'uppercase', marginBottom: 3 }}>Portfolio Value</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: valC }}>${(total_current_value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</div>
        </Card>
        <Card darkMode={darkMode} accent={totalPnL >= 0 ? '#10b981' : '#ef4444'}>
          <div style={{ fontSize: 9, color: subC, textTransform: 'uppercase', marginBottom: 3 }}>Total P&L</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: totalPnL >= 0 ? '#10b981' : '#ef4444' }}>
            {totalPnL >= 0 ? '+' : ''}${Math.abs(totalPnL).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </div>
        </Card>
        {symbols.map(sym => {
          const p = positions[sym] || {};
          return (
            <Card key={sym} darkMode={darkMode} accent={STOCK_C[sym] || '#6366f1'}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
                <span style={{ fontSize: 13, fontWeight: 800, color: STOCK_C[sym] }}>{sym}</span>
                <span style={{ fontSize: 9, fontWeight: 700, padding: '1px 6px', borderRadius: 4,
                  background: p.pnl >= 0 ? '#d1fae5' : '#fee2e2', color: p.pnl >= 0 ? '#065f46' : '#7f1d1d' }}>
                  {(p.pnl_pct || 0) >= 0 ? '+' : ''}{(p.pnl_pct || 0).toFixed(2)}%
                </span>
              </div>
              <div style={{ fontSize: 11, fontWeight: 700, color: valC }}>${(p.current_price || 0).toFixed(2)}</div>
              <div style={{ fontSize: 9, color: subC }}>Qty: {(p.quantity || 0).toFixed(2)} · Val: ${(p.current_value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</div>
            </Card>
          );
        })}
      </div>

      {/* ─── Row 2: Drift Over Time (main graph) + Agent Reason ─── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 12 }}>
        <Card darkMode={darkMode} title="Drift Over Time" subtitle="Actual weight − target weight (30-day rolling)" accent="#f59e0b">
          <div style={{ height: 200 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={drift_timeline} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridC} />
                <XAxis dataKey="date" tick={{ fontSize: 8, fill: tickC }} tickLine={false} axisLine={false}
                  interval={Math.max(1, Math.floor(drift_timeline.length / 6))} />
                <YAxis tick={{ fontSize: 8, fill: tickC }} tickLine={false} axisLine={false}
                  tickFormatter={v => `${(v * 100).toFixed(1)}%`} />
                <ReferenceLine y={0}  stroke={darkMode ? '#475569' : '#cbd5e1'} strokeDasharray="4 2" />
                <ReferenceLine y={ drift_threshold}  stroke="#f59e0b" strokeDasharray="3 3" strokeWidth={1.5} label={{ value: `+${threshPct.toFixed(0)}%`, position: 'right', fontSize: 8, fill: '#f59e0b' }} />
                <ReferenceLine y={-drift_threshold}  stroke="#f59e0b" strokeDasharray="3 3" strokeWidth={1.5} label={{ value: `-${threshPct.toFixed(0)}%`, position: 'right', fontSize: 8, fill: '#f59e0b' }} />
                <Tooltip content={<TT darkMode={darkMode} fmt={(v, n) => `${(v * 100).toFixed(2)}%`} />} />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                {symbols.map(sym => (
                  <Area key={sym} type="monotone" dataKey={`${sym}_drift`} name={`${sym} Drift`}
                    stroke={STOCK_C[sym] || '#6366f1'} fill={STOCK_C[sym] || '#6366f1'}
                    fillOpacity={0.12} strokeWidth={2} dot={false} animationDuration={800} />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Agent Reason + Actions */}
        <Card darkMode={darkMode} title="Agent Decision" subtitle="Rebalancer agent output" accent={ss.dot}>
          <div style={{ fontSize: 11, color: valC, lineHeight: 1.6, marginBottom: 10,
            padding: '8px 10px', borderRadius: 6,
            background: darkMode ? '#0f172a' : '#f8fafc',
            border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}` }}>
            {rebalancer?.reason || 'No agent decision available.'}
          </div>
          {Object.entries(actions).length > 0 ? (
            <div>
              <div style={{ fontSize: 9, fontWeight: 700, color: subC, textTransform: 'uppercase', marginBottom: 6 }}>Actions Recommended</div>
              {Object.entries(actions).map(([sym, act]) => (
                <div key={sym} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '6px 10px', borderRadius: 6, marginBottom: 5,
                  background: act.includes('Sell') ? '#fee2e2' : '#d1fae5',
                  border: `1px solid ${act.includes('Sell') ? '#fca5a5' : '#6ee7b7'}` }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: STOCK_C[sym] || '#6366f1' }}>{sym}</span>
                  <span style={{ fontSize: 11, fontWeight: 700, color: act.includes('Sell') ? '#7f1d1d' : '#065f46' }}>{act}</span>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ fontSize: 11, color: subC, textAlign: 'center', padding: '10px 0' }}>
              ✅ No rebalancing actions needed
            </div>
          )}
        </Card>
      </div>

      {/* ─── Row 3: Weight Comparison + Drift per Symbol ─── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Card darkMode={darkMode} title="Current vs Target Weight" subtitle="How actual allocation compares to target">
          <div style={{ height: 180 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weightBarData} margin={{ top: 4, right: 4, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridC} vertical={false} />
                <XAxis dataKey="sym" tick={{ fontSize: 10, fill: tickC }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 9, fill: tickC }} tickLine={false} axisLine={false} tickFormatter={v => `${v}%`} />
                <Tooltip content={<TT darkMode={darkMode} fmt={(v) => `${v.toFixed(2)}%`} />} />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Bar dataKey="Target"  fill={darkMode ? '#334155' : '#e2e8f0'} radius={[3, 3, 0, 0]} />
                <Bar dataKey="Current" radius={[3, 3, 0, 0]}>
                  {weightBarData.map((entry, i) => (
                    <Cell key={entry.sym} fill={STOCK_C[entry.sym] || '#6366f1'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card darkMode={darkMode} title="Drift per Symbol" subtitle="Drift magnitude vs threshold boundary">
          <div style={{ height: 180 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={driftBarData} layout="vertical" margin={{ top: 4, right: 60, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridC} horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 8, fill: tickC }} tickLine={false} axisLine={false} tickFormatter={v => `${v}%`} />
                <YAxis type="category" dataKey="sym" tick={{ fontSize: 11, fill: tickC, fontWeight: 700 }} tickLine={false} axisLine={false} width={40} />
                <ReferenceLine x={threshPct}  stroke="#f59e0b" strokeDasharray="3 3" />
                <ReferenceLine x={-threshPct} stroke="#f59e0b" strokeDasharray="3 3" />
                <Tooltip content={<TT darkMode={darkMode} fmt={(v) => `${v.toFixed(2)}%`} />} />
                <Bar dataKey="drift" name="Drift" radius={[0, 4, 4, 0]}>
                  {driftBarData.map((entry) => (
                    <Cell key={entry.sym}
                      fill={Math.abs(entry.drift) >= threshPct ? '#ef4444' : STOCK_C[entry.sym] || '#10b981'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div style={{ display: 'flex', gap: 12, marginTop: 6, fontSize: 9, color: subC }}>
            <span>🟡 Lines = ±{threshPct.toFixed(0)}% threshold</span>
            <span>🔴 Red bars = rebalance trigger</span>
          </div>
        </Card>
      </div>

      {/* ─── Row 4: Price History + P&L ─── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Card darkMode={darkMode} title="Price History (Last 30 Days)" subtitle="Close price per symbol since portfolio was initialized">
          <div style={{ height: 180 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={priceHistData} margin={{ top: 4, right: 4, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridC} />
                <XAxis dataKey="date" tick={{ fontSize: 8, fill: tickC }} tickLine={false} axisLine={false}
                  interval={Math.max(1, Math.floor(priceHistData.length / 5))} />
                <YAxis tick={{ fontSize: 8, fill: tickC }} tickLine={false} axisLine={false} tickFormatter={v => `$${v}`} />
                <Tooltip content={<TT darkMode={darkMode} fmt={(v) => `$${v.toFixed(2)}`} />} />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                {symbols.map(sym => (
                  <Line key={sym} type="monotone" dataKey={sym}
                    stroke={STOCK_C[sym] || '#6366f1'} strokeWidth={2}
                    dot={false} animationDuration={700} connectNulls />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card darkMode={darkMode} title="Position P&L" subtitle="Profit / Loss per symbol vs buy price">
          <div style={{ height: 180 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pnlData} margin={{ top: 4, right: 4, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridC} vertical={false} />
                <XAxis dataKey="sym" tick={{ fontSize: 10, fill: tickC }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 9, fill: tickC }} tickLine={false} axisLine={false} tickFormatter={v => `$${v}`} />
                <ReferenceLine y={0} stroke={darkMode ? '#475569' : '#cbd5e1'} />
                <Tooltip content={<TT darkMode={darkMode} fmt={(v, n) => n.includes('%') ? `${v.toFixed(3)}%` : `$${v.toLocaleString('en-IN')}`} />} />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Bar dataKey="P&L ($)" radius={[4, 4, 0, 0]}>
                  {pnlData.map(entry => (
                    <Cell key={entry.sym} fill={entry['P&L ($)'] >= 0 ? '#10b981' : '#ef4444'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* ─── Row 5: Position table ─── */}
      <Card darkMode={darkMode} title="Position Details" subtitle="Full breakdown from portfolio state & agent computation">
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
            <thead>
              <tr style={{ borderBottom: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}` }}>
                {['Symbol','Buy Price','Current Price','Qty','Current Val','Target Wt','Current Wt','Drift','P&L ($)','P&L (%)','Status'].map(h => (
                  <th key={h} style={{ padding: '6px 10px', textAlign: 'left', fontSize: 9, fontWeight: 700, textTransform: 'uppercase', color: subC }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {symbols.map(sym => {
                const p = positions[sym] || {};
                const d = diagnostics[sym] || {};
                const over = d.eligible_for_action;
                return (
                  <tr key={sym} style={{ borderBottom: `1px solid ${darkMode ? '#1e293b' : '#f8fafc'}` }}>
                    <td style={{ padding: '8px 10px', fontWeight: 800, color: STOCK_C[sym] || '#6366f1' }}>{sym}</td>
                    <td style={{ padding: '8px 10px', color: valC }}>${(p.buy_price || 0).toFixed(2)}</td>
                    <td style={{ padding: '8px 10px', color: valC }}>${(p.current_price || 0).toFixed(2)}</td>
                    <td style={{ padding: '8px 10px', color: valC }}>{(p.quantity || 0).toFixed(2)}</td>
                    <td style={{ padding: '8px 10px', color: valC }}>${(p.current_value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</td>
                    <td style={{ padding: '8px 10px', color: valC }}>
                      {((p.target_weight || 0) * 100).toFixed(1)}%
                      <div style={{ fontSize: 8, color: subC }}>${((p.target_weight || 0) * (total_current_value || 0)).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</div>
                    </td>
                    <td style={{ padding: '8px 10px', color: valC }}>
                      {((p.current_weight || 0) * 100).toFixed(1)}%
                      <div style={{ fontSize: 8, color: subC }}>${(p.current_value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</div>
                    </td>
                    <td style={{ padding: '8px 10px', fontWeight: 700, color: Math.abs(p.drift || 0) >= drift_threshold ? '#ef4444' : '#10b981' }}>
                      {(p.drift || 0) >= 0 ? '+' : ''}{((p.drift || 0) * 100).toFixed(2)}%
                      <div style={{ fontSize: 8, color: subC }}>${Math.abs((p.drift || 0) * (total_current_value || 0)).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</div>
                    </td>
                    <td style={{ padding: '8px 10px', fontWeight: 700, color: (p.pnl || 0) >= 0 ? '#10b981' : '#ef4444' }}>
                      {(p.pnl || 0) >= 0 ? '+' : ''}${Math.abs(p.pnl || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    </td>
                    <td style={{ padding: '8px 10px', fontWeight: 700, color: (p.pnl_pct || 0) >= 0 ? '#10b981' : '#ef4444' }}>
                      {(p.pnl_pct || 0) >= 0 ? '+' : ''}{(p.pnl_pct || 0).toFixed(3)}%
                    </td>
                    <td style={{ padding: '8px 10px' }}>
                      <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 8px', borderRadius: 4,
                        background: over ? '#fee2e2' : '#d1fae5', color: over ? '#7f1d1d' : '#065f46' }}>
                        {over ? '⚠ REBALANCE' : '✓ STABLE'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
