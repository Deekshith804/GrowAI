import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import KPICards from './components/KPICards';
import SecondaryCharts from './components/SecondaryCharts';
import HistorySidebar from './components/HistorySidebar';
import DecisionTable from './components/DecisionTable';
import TrustGauge from './components/TrustGauge';
import FeaturesPanel from './components/FeaturesPanel';
import RebalancerCard from './components/RebalancerCard';
import RebalancerPage from './pages/RebalancerPage';
import MarketAnalysisPage from './pages/MarketAnalysisPage';
import PortfolioRiskPage from './pages/PortfolioRiskPage';
import InputPage from './pages/InputPage';
import AnalyzingScreen from './pages/AnalyzingScreen';
import { calculateMetrics, generateInsights, filterData } from './utils/calculations';

/* ═══════════════════════════════════════════════════════════════════════════
   Card — Power BI styled tile
   ═══════════════════════════════════════════════════════════════════════════ */
function Tile({ title, children, darkMode, style = {}, accent }) {
  return (
    <div style={{
      background: darkMode ? '#1e293b' : '#ffffff',
      border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}`,
      borderTop: accent ? `3px solid ${accent}` : undefined,
      borderRadius: 10, padding: '14px 16px',
      transition: 'background 0.2s, border-color 0.2s',
      ...style,
    }}>
      {title && (
        <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em',
          color: darkMode ? '#64748b' : '#94a3b8', marginBottom: 10 }}>{title}</div>
      )}
      {children}
    </div>
  );
}

/* ── Allocation mini-cards for Overview ── */
function AllocationCards({ portfolio, symbols, darkMode }) {
  const allocation = portfolio?.allocation || {};
  const COLORS = { AAPL: '#3b82f6', GOOG: '#22c55e', MSFT: '#a855f7', AMZN: '#f59e0b' };
  const valC = darkMode ? '#e2e8f0' : '#1e293b';
  const subC = darkMode ? '#64748b' : '#94a3b8';

  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${symbols.length}, 1fr)`, gap: 10 }}>
      {symbols.map(sym => {
        const a = allocation[sym];
        if (!a) return (
          <Tile key={sym} darkMode={darkMode} accent={COLORS[sym] || '#6366f1'}>
            <div style={{ fontSize: 14, fontWeight: 800, color: COLORS[sym] || '#6366f1' }}>{sym}</div>
            <div style={{ fontSize: 11, color: subC, marginTop: 4 }}>Not allocated</div>
          </Tile>
        );
        return (
          <Tile key={sym} darkMode={darkMode} accent={COLORS[sym] || '#6366f1'}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: 14, fontWeight: 800, color: COLORS[sym] || '#6366f1' }}>{sym}</span>
              <span style={{ fontSize: 18, fontWeight: 800, color: valC }}>{(a.weight * 100).toFixed(1)}%</span>
            </div>
            <div style={{ height: 5, borderRadius: 3, background: darkMode ? '#334155' : '#f1f5f9', overflow: 'hidden', marginBottom: 8 }}>
              <div style={{ height: '100%', borderRadius: 3, width: `${a.weight * 100}%`, background: COLORS[sym] || '#6366f1', transition: 'width 0.8s' }} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
              <div>
                <div style={{ fontSize: 9, color: subC, textTransform: 'uppercase' }}>Allocation</div>
                <div style={{ fontSize: 12, fontWeight: 700, color: valC }}>${(a.dollar_allocation || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</div>
              </div>
              <div>
                <div style={{ fontSize: 9, color: subC, textTransform: 'uppercase' }}>Exp. Return</div>
                <div style={{ fontSize: 12, fontWeight: 700, color: (a.predicted_return || 0) >= 0 ? '#10b981' : '#ef4444' }}>
                  {((a.predicted_return || 0) * 100).toFixed(3)}%
                </div>
              </div>
            </div>
          </Tile>
        );
      })}
    </div>
  );
}

function LoadingSpinner({ darkMode }) {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', background: darkMode ? '#0f172a' : '#f8fafc' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: 44, height: 44, margin: '0 auto 16px', border: '4px solid #bfdbfe', borderTopColor: '#1d4ed8', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <div style={{ color: '#94a3b8', fontSize: 13, fontWeight: 500 }}>Loading Intelligence Suite…</div>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

function FailedBanner({ failed, darkMode }) {
  if (!failed || failed.length === 0) return null;
  return (
    <div style={{
      background: darkMode ? 'rgba(234,179,8,0.1)' : '#fefce8',
      border: `1px solid ${darkMode ? 'rgba(234,179,8,0.3)' : '#fde68a'}`,
      borderRadius: 8, padding: '8px 14px', marginBottom: 12,
      display: 'flex', alignItems: 'center', gap: 8, fontSize: 11,
    }}>
      <span>⚠️</span>
      <span style={{ color: darkMode ? '#fbbf24' : '#92400e', fontWeight: 600 }}>
        Partial data — failed: <strong>{failed.join(', ')}</strong>
      </span>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   OVERVIEW PAGE — 3 rows, no scroll
   Row 1: KPI cards
   Row 2: Allocation cards (left 2/3) + Rebalancer card (right 1/3)
   Row 3: Compact decision strip
   ═══════════════════════════════════════════════════════════════════════════ */
function OverviewPage({ data, filteredData, metrics, darkMode, rebalancer, hasAnalysisRun }) {
  const symbols   = data?.symbols || [];
  const decision  = data?.decision || {};
  const trust     = data?.trust || {};
  const STOCK_C   = { AAPL: '#3b82f6', GOOG: '#22c55e', MSFT: '#a855f7', AMZN: '#f59e0b' };
  const subC      = darkMode ? '#64748b' : '#94a3b8';
  const valC      = darkMode ? '#e2e8f0' : '#1e293b';
  const rowBg     = darkMode ? '#0f172a' : '#f8fafc';
  const border    = darkMode ? '#334155' : '#e2e8f0';

  const actionBadge = (action) => {
    if (action === 'FULL_INVEST') return { bg: '#d1fae5', c: '#065f46', label: 'FULL INVEST' };
    if (action === 'PARTIAL')     return { bg: '#fef3c7', c: '#78350f', label: 'PARTIAL'    };
    return                               { bg: '#f1f5f9', c: '#64748b', label: 'NO ACTION'  };
  };

  return (
    <>
      <FailedBanner failed={data?.system_summary?.failed_symbols} darkMode={darkMode} />

      {/* ─── Row 1: KPI cards ─── */}
      <KPICards metrics={metrics} darkMode={darkMode} rebalancer={rebalancer} hasAnalysisRun={hasAnalysisRun} />

      {/* ─── Row 2: Allocation cards + Rebalancer ─── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 12, marginBottom: 12 }}>

        {/* Allocation cards */}
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${symbols.length || 2}, 1fr)`, gap: 10 }}>
          {symbols.map((sym, i) => {
            const a = data?.portfolio?.allocation?.[sym];
            const color = STOCK_C[sym] || '#6366f1';
            return (
              <div key={sym} style={{
                background: darkMode ? '#1e293b' : '#fff',
                border: `1px solid ${border}`, borderTop: `3px solid ${color}`,
                borderRadius: 10, padding: '12px 14px', overflow: 'hidden',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontSize: 15, fontWeight: 800, color }}>{sym}</span>
                  <span style={{ fontSize: 20, fontWeight: 800, color: valC }}>
                    {a ? `${(a.weight * 100).toFixed(1)}%` : '—'}
                  </span>
                </div>
                {a && (
                  <>
                    <div style={{ height: 4, borderRadius: 2, background: border, overflow: 'hidden', marginBottom: 8 }}>
                      <div style={{ height: '100%', width: `${a.weight * 100}%`, background: color, borderRadius: 2, transition: 'width 0.8s' }} />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
                      <div>
                        <div style={{ fontSize: 9, color: subC, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Allocated</div>
                        <div style={{ fontSize: 11, fontWeight: 700, color: valC, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          ${(a.dollar_allocation || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: 9, color: subC, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Exp. Return</div>
                        <div style={{ fontSize: 11, fontWeight: 700, color: (a.predicted_return || 0) >= 0 ? '#10b981' : '#ef4444' }}>
                          {((a.predicted_return || 0) * 100).toFixed(3)}%
                        </div>
                      </div>
                    </div>
                  </>
                )}
                {!a && <div style={{ fontSize: 10, color: subC }}>Not allocated in this run</div>}
              </div>
            );
          })}
        </div>

        {/* Rebalancer card */}
        <RebalancerCard rebalancer={rebalancer} darkMode={darkMode} />
      </div>

      {/* ─── Row 3: Compact decision strip ─── */}
      <div style={{
        background: darkMode ? '#1e293b' : '#fff',
        border: `1px solid ${border}`, borderRadius: 10, padding: '12px 16px',
        display: 'grid', gridTemplateColumns: `repeat(${Math.max(symbols.length, 1) + 2}, 1fr)`, gap: 10,
        alignItems: 'center', marginBottom: 12,
      }}>
        {/* Trust */}
        <div>
          <div style={{ fontSize: 9, color: subC, textTransform: 'uppercase', marginBottom: 2 }}>Trust</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: '#10b981' }}>{(trust.trust_score || 0).toFixed(2)}</div>
          <div style={{ fontSize: 9, color: trust.trust_score >= 0.75 ? '#10b981' : trust.trust_score >= 0.5 ? '#f59e0b' : '#ef4444', marginTop: 1 }}>
            {trust.trust_score >= 0.75 ? '✅ Safe to execute' : trust.trust_score >= 0.5 ? '⚠️ Use caution' : '🚫 Avoid'}
          </div>
        </div>
        {/* Confidence */}
        <div>
          <div style={{ fontSize: 9, color: subC, textTransform: 'uppercase', marginBottom: 2 }}>Confidence</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: '#3b82f6' }}>{((decision.overall_confidence || 0) * 100).toFixed(1)}%</div>
        </div>
        {/* Per-symbol actions — verbose labels */}
        {symbols.map(sym => {
          const act   = decision?.actions?.[sym];
          const badge = actionBadge(act?.action || '');
          const VERBOSE = {
            FULL_INVEST: 'Strong opportunity → invest',
            PARTIAL:     'Selective allocation',
            NO_ACTION:   'Capital preserved',
          };
          return (
            <div key={sym} style={{ borderLeft: `2px solid ${STOCK_C[sym] || '#e2e8f0'}`, paddingLeft: 10 }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: STOCK_C[sym] || subC, marginBottom: 3 }}>{sym}</div>
              <span style={{ fontSize: 8, fontWeight: 700, padding: '2px 7px', borderRadius: 4, background: badge.bg, color: badge.c }}>
                {badge.label}
              </span>
              <div style={{ fontSize: 9, color: subC, marginTop: 3, lineHeight: 1.3 }}>
                {VERBOSE[act?.action] || '—'}
              </div>
            </div>
          );
        })}
      </div>

      {/* ─── System Summary Card ─── */}
      {(data?.top_asset || data?.worst_asset || data?.prediction_summary) && (() => {
        const topSym   = data.top_asset;
        const worstSym = data.worst_asset;
        const predSum  = data.prediction_summary || {};
        const meanRet  = predSum.mean_predicted_return || 0;
        const meanAcc  = predSum.mean_prediction_accuracy || 0;
        const outlook  = meanRet > 0.003 ? 'Bullish' : meanRet > 0 ? 'Neutral' : 'Bearish';
        const outlookC = meanRet > 0.003 ? '#10b981' : meanRet > 0 ? '#f59e0b' : '#ef4444';
        const topAlloc = data?.portfolio?.allocation?.[topSym] || {};
        const wrstAlloc= data?.portfolio?.allocation?.[worstSym] || {};
        return (
          <div style={{
            background: darkMode ? '#1e293b' : '#fff',
            border: `1px solid ${border}`, borderRadius: 10, padding: '12px 16px',
            display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 12,
          }}>
            {/* Top Opportunity */}
            <div>
              <div style={{ fontSize: 9, color: subC, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>🚀 Top Opportunity</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 16, fontWeight: 800, color: STOCK_C[topSym] || '#10b981' }}>{topSym || '—'}</span>
                {topAlloc.predicted_return != null && (
                  <span style={{ fontSize: 10, fontWeight: 700, padding: '1px 7px', borderRadius: 4, background: '#d1fae5', color: '#065f46' }}>
                    +{(topAlloc.predicted_return * 100).toFixed(3)}%
                  </span>
                )}
              </div>
              <div style={{ fontSize: 9, color: subC, marginTop: 2 }}>Highest predicted return</div>
            </div>

            {/* Weakest Asset */}
            <div>
              <div style={{ fontSize: 9, color: subC, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>⚠️ Weakest Asset</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 16, fontWeight: 800, color: STOCK_C[worstSym] || '#ef4444' }}>{worstSym || '—'}</span>
                {wrstAlloc.predicted_return != null && (
                  <span style={{ fontSize: 10, fontWeight: 700, padding: '1px 7px', borderRadius: 4, background: '#fee2e2', color: '#7f1d1d' }}>
                    {(wrstAlloc.predicted_return * 100).toFixed(3)}%
                  </span>
                )}
              </div>
              <div style={{ fontSize: 9, color: subC, marginTop: 2 }}>Lowest predicted return</div>
            </div>

            {/* System Outlook */}
            <div>
              <div style={{ fontSize: 9, color: subC, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>🌐 System Outlook</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: outlookC }}>{outlook}</div>
              <div style={{ fontSize: 9, color: subC, marginTop: 2 }}>
                Avg return {(meanRet * 100).toFixed(3)}% · Accuracy {(meanAcc * 100).toFixed(1)}%
              </div>
            </div>
          </div>
        );
      })()}

      {/* ─── SecondaryCharts (Volume + Portfolio Range) — NOT removed ─── */}
      {filteredData && (
        <div>
          <SecondaryCharts filteredData={filteredData} metrics={metrics} darkMode={darkMode} />
        </div>
      )}
    </>
  );
}


export default function App() {
  const [screen, setScreen] = useState('input');
  const [dashboardData, setDashboardData] = useState(null);
  const [portfolioState, setPortfolioState] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [hasAnalysisRun, setHasAnalysisRun] = useState(false);

  const [darkMode, setDarkMode] = useState(() => {
    try { return localStorage.getItem('sa-dark') === 'true'; } catch { return false; }
  });
  useEffect(() => {
    document.body.style.transition = 'background-color 0.3s, color 0.3s';
    document.body.style.background = darkMode ? '#0f172a' : '#f1f5f9';
    if (darkMode) document.body.classList.add('dark');
    else document.body.classList.remove('dark');
    try { localStorage.setItem('sa-dark', String(darkMode)); } catch {}
  }, [darkMode]);

  const [activeNav, setActiveNav] = useState('overview');
  const historyOpen = activeNav === 'history';
  const handleNavChange = (id) => {
    if (id === 'history') setActiveNav(prev => prev === 'history' ? 'overview' : 'history');
    else setActiveNav(id);
  };

  const [selectedSymbols, setSelectedSymbols] = useState([]);
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [highlightedStock, setHighlightedStock] = useState(null);

  const runAnalysis = useCallback(async ({ amount, risk, duration }) => {
    setScreen('analyzing');
    setError(null);
    try {
      const res = await fetch('/api/run-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount, risk, duration }),
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.message || `HTTP ${res.status}`);
      }
      const json = await res.json();
      const data = json.data || json;
      setDashboardData(data);
      setSelectedSymbols(data.symbols || []);
      setLastUpdated(new Date());
      setHasAnalysisRun(true);
      setActiveNav('overview');
      setScreen('dashboard');
      fetchState();
    } catch (err) {
      console.error('[runAnalysis]', err);
      setError(err.message);
      setScreen('input');
    }
  }, []);

  const fetchState = useCallback(async () => {
    try {
      const res = await fetch('/api/state');
      if (res.ok) setPortfolioState(await res.json());
    } catch {}
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/latest');
        if (res.ok) {
          const data = await res.json();
          if (data?.symbols) {
            setDashboardData(data);
            setSelectedSymbols(data.symbols);
            setLastUpdated(new Date());
            setHasAnalysisRun(true);
          }
        }
      } catch {}
      fetchState();
    })();
  }, [fetchState]);

  useEffect(() => {
    window.updateDashboard = (d) => { setDashboardData(d); setLastUpdated(new Date()); };
    return () => { delete window.updateDashboard; };
  }, []);

  const handleSymbolToggle = (sym) =>
    setSelectedSymbols(prev =>
      prev.includes(sym) ? (prev.length > 1 ? prev.filter(s => s !== sym) : prev) : [...prev, sym]
    );

  const handleExport = () => {
    if (!dashboardData) return;
    const blob = new Blob([JSON.stringify(dashboardData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    Object.assign(document.createElement('a'), { href: url, download: `sovereign-report-${new Date().toISOString().split('T')[0]}.json` }).click();
    URL.revokeObjectURL(url);
  };

  if (screen === 'input') return <InputPage onSubmit={runAnalysis} />;
  if (screen === 'analyzing') return <AnalyzingScreen />;
  if (!dashboardData) return <LoadingSpinner darkMode={darkMode} />;

  const effectiveSymbols = selectedSymbols.length ? selectedSymbols : (dashboardData.symbols || []);
  const filteredData = filterData(dashboardData, effectiveSymbols, dateRange);
  const metrics = calculateMetrics(filteredData);
  const insights = generateInsights(filteredData, metrics);
  const allSymbols = dashboardData.symbols || [];
  const rebalancer = dashboardData.rebalancer || null;

  const mainBg = darkMode ? '#0f172a' : '#f1f5f9';
  const mainRight = historyOpen ? 360 : 0;

  return (
    <div style={{ minHeight: '100vh', background: mainBg, transition: 'background 0.3s' }}>
      <Sidebar onExport={handleExport} darkMode={darkMode} activeNav={activeNav} onNavChange={handleNavChange} />

      <Header
        symbols={allSymbols} selectedSymbols={effectiveSymbols}
        onSymbolToggle={handleSymbolToggle}
        dateRange={dateRange} onDateRangeChange={setDateRange}
        lastUpdated={lastUpdated} darkMode={darkMode}
        onToggleDark={() => setDarkMode(v => !v)}
        onNewAnalysis={() => setScreen('input')}
      />

      <main style={{
        marginLeft: 190, marginRight: mainRight,
        padding: '68px 16px 80px', minHeight: '100vh',
        transition: 'margin-right 0.3s cubic-bezier(0.22,1,0.36,1)',
      }}>
        <div key={activeNav === 'history' ? 'overview' : activeNav}
          style={{ animation: 'fadeInPage 0.2s ease-out both' }}>

          {(activeNav === 'overview' || activeNav === 'history') && (
            <OverviewPage
              data={dashboardData} filteredData={filteredData}
              metrics={metrics} darkMode={darkMode}
              rebalancer={rebalancer} hasAnalysisRun={hasAnalysisRun}
            />
          )}

          {activeNav === 'market' && (
            <MarketAnalysisPage data={dashboardData} metrics={metrics} filteredData={filteredData} darkMode={darkMode} />
          )}

          {activeNav === 'risk' && (
            <PortfolioRiskPage data={dashboardData} metrics={metrics} darkMode={darkMode} />
          )}

          {activeNav === 'rebalancer' && (
            <RebalancerPage darkMode={darkMode} />
          )}

          {activeNav === 'decision' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 12 }}>
              <DecisionTable decision={dashboardData.decision} darkMode={darkMode} />
              <TrustGauge trust={dashboardData.trust} darkMode={darkMode} />
            </div>
          )}

          {activeNav === 'features' && (
            <FeaturesPanel
              features={dashboardData.features}
              symbols={dashboardData.symbols}
              darkMode={darkMode}
              data={dashboardData}
            />
          )}
        </div>

        {lastUpdated && (
          <div style={{ textAlign: 'center', fontSize: 10, color: '#64748b', marginTop: 14 }}>
            ⚡ Last updated: <strong>{lastUpdated.toLocaleTimeString()}</strong>
            {hasAnalysisRun && <> · <button style={{ color: '#3b82f6', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: 10 }} onClick={() => setScreen('input')}>🔄 New Analysis</button></>}
          </div>
        )}
      </main>

      {/* ── Sticky AI Caution Footer ── */}
      <div style={{
        position: 'fixed', bottom: 0, left: 190, right: mainRight,
        background: darkMode ? 'rgba(15,23,42,0.95)' : 'rgba(248,250,252,0.95)',
        backdropFilter: 'blur(8px)',
        borderTop: `1px solid ${darkMode ? '#1e293b' : '#e2e8f0'}`,
        padding: '6px 20px', zIndex: 40,
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
        transition: 'left 0.3s, right 0.3s',
      }}>
        <span style={{ fontSize: 13, opacity: 0.7 }}>⚠️</span>
        <span style={{ fontSize: 10, color: darkMode ? '#64748b' : '#94a3b8', textAlign: 'center' }}>
          <strong style={{ color: darkMode ? '#475569' : '#64748b' }}>AI Caution:</strong>
          {' '}Sovereign Architect uses AI-generated analysis. Results may contain errors and should not be considered financial advice.
          Always consult a qualified financial advisor before making investment decisions.
        </span>
      </div>

      <HistorySidebar filteredData={filteredData} darkMode={darkMode} isOpen={historyOpen} onClose={() => setActiveNav('overview')} />
      <style>{`@keyframes fadeInPage { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }`}</style>
    </div>
  );
}
