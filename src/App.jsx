import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import KPICards from './components/KPICards';
import PriceChart from './components/PriceChart';
import InsightsPanel from './components/InsightsPanel';
import SecondaryCharts from './components/SecondaryCharts';
import StockCards from './components/StockCards';
import HistorySidebar from './components/HistorySidebar';
import MarketAnalysisPage from './pages/MarketAnalysisPage';
import PortfolioRiskPage from './pages/PortfolioRiskPage';
import { calculateMetrics, generateInsights, filterData } from './utils/calculations';

const REFRESH_INTERVAL = 5000;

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

/* ── Overview page (original dashboard) ── */
function OverviewPage({ filteredData, metrics, insights, highlightedStock, onLegendClick, onStockCardClick, darkMode }) {
  return (
    <>
      <KPICards metrics={metrics} darkMode={darkMode} />

      <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
        <div style={{ flex: '0 0 62%' }}>
          <PriceChart filteredData={filteredData} metrics={metrics} highlightedStock={highlightedStock} onLegendClick={onLegendClick} darkMode={darkMode} />
        </div>
        <div style={{ flex: '0 0 calc(38% - 16px)' }}>
          <InsightsPanel insights={insights} metrics={metrics} darkMode={darkMode} />
        </div>
      </div>

      <div style={{ display: 'flex', gap: 16 }}>
        <div style={{ flex: '0 0 62%' }}>
          <SecondaryCharts filteredData={filteredData} metrics={metrics} darkMode={darkMode} />
        </div>
        <div style={{ flex: '0 0 calc(38% - 16px)', display: 'flex' }}>
          <StockCards metrics={metrics} onCardClick={onStockCardClick} highlightedStock={highlightedStock} darkMode={darkMode} />
        </div>
      </div>
    </>
  );
}

export default function App() {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading,       setLoading]       = useState(true);
  const [error,         setError]         = useState(null);
  const [lastUpdated,   setLastUpdated]   = useState(null);

  /* ── Dark mode ── */
  const [darkMode, setDarkMode] = useState(() => {
    try { return localStorage.getItem('sa-dark') === 'true'; } catch { return false; }
  });
  useEffect(() => {
    document.body.style.transition = 'background-color 0.3s, color 0.3s';
    document.body.style.background = darkMode ? '#0f172a' : '#f1f5f9';
    if (darkMode) document.body.classList.add('dark');
    else          document.body.classList.remove('dark');
    try { localStorage.setItem('sa-dark', String(darkMode)); } catch {}
  }, [darkMode]);

  /* ── Navigation ── */
  const [activeNav, setActiveNav] = useState('overview');
  const historyOpen = activeNav === 'history';

  const handleNavChange = (id) => {
    if (id === 'history') setActiveNav(prev => prev === 'history' ? 'overview' : 'history');
    else setActiveNav(id);
  };

  /* ── Filters ── */
  const [selectedSymbols,  setSelectedSymbols]  = useState([]);
  const [dateRange,        setDateRange]        = useState({ start: '', end: '' });
  const [highlightedStock, setHighlightedStock] = useState(null);

  /* ── Data fetch ── */
  const fetchData = useCallback(() => {
    fetch('/output.json', { cache: 'no-store' })
      .then(res => { if (!res.ok) throw new Error(`HTTP ${res.status}`); return res.json(); })
      .then(data => {
        setDashboardData(data);
        setLastUpdated(new Date());
        setLoading(false);
        setError(null);
        setSelectedSymbols(prev => prev.length === 0 ? data.symbols : prev);
      })
      .catch(err => { setError(err.message); setLoading(false); });
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => {
    const id = setInterval(fetchData, REFRESH_INTERVAL);
    return () => clearInterval(id);
  }, [fetchData]);

  function updateDashboard(d) { setDashboardData(d); setLastUpdated(new Date()); }
  useEffect(() => { window.updateDashboard = updateDashboard; return () => { delete window.updateDashboard; }; }, []);

  const handleSymbolToggle = (sym) =>
    setSelectedSymbols(prev =>
      prev.includes(sym)
        ? (prev.length > 1 ? prev.filter(s => s !== sym) : prev)
        : [...prev, sym]
    );

  const handleExport = () => {
    if (!dashboardData) return;
    const blob = new Blob([JSON.stringify(dashboardData, null, 2)], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    Object.assign(document.createElement('a'), { href: url, download: `sovereign-report-${new Date().toISOString().split('T')[0]}.json` }).click();
    URL.revokeObjectURL(url);
  };

  /* ── Loading / Error ── */
  if (loading) return <LoadingSpinner darkMode={darkMode} />;
  if (error)   return (
    <div style={{ position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: darkMode ? '#0f172a' : '#f8fafc' }}>
      <div style={{ background: darkMode ? '#1e293b' : '#fff', borderRadius: 12, padding: 32, textAlign: 'center', maxWidth: 340 }}>
        <div style={{ fontSize: 40, marginBottom: 12 }}>⚠️</div>
        <div style={{ fontWeight: 600, color: darkMode ? '#f1f5f9' : '#1e293b', marginBottom: 6 }}>Failed to load data</div>
        <div style={{ color: '#94a3b8', fontSize: 13, marginBottom: 16 }}>{error}</div>
        <button onClick={fetchData} style={{ background: '#1d4ed8', color: '#fff', border: 'none', padding: '8px 20px', borderRadius: 8, cursor: 'pointer', fontWeight: 600 }}>Retry</button>
      </div>
    </div>
  );

  /* ── Derived data ── */
  const effectiveSymbols = selectedSymbols.length ? selectedSymbols : (dashboardData?.symbols || []);
  const filteredData     = filterData(dashboardData, effectiveSymbols, dateRange);
  const metrics          = calculateMetrics(filteredData);
  const insights         = generateInsights(filteredData, metrics);
  const allSymbols       = dashboardData?.symbols || [];

  const mainBg     = darkMode ? '#0f172a' : '#f1f5f9';
  const mainRight  = historyOpen ? 360 : 0;

  /* Page title mapping */
  const PAGE_TITLES = {
    overview: null,
    market:   'Market Analysis',
    risk:     'Portfolio Risk',
    history:  null,
  };

  return (
    <div style={{ minHeight: '100vh', background: mainBg, transition: 'background 0.3s' }}>

      <Sidebar
        onExport={handleExport}
        darkMode={darkMode}
        activeNav={activeNav}
        onNavChange={handleNavChange}
      />

      <Header
        symbols={allSymbols}
        selectedSymbols={effectiveSymbols}
        onSymbolToggle={handleSymbolToggle}
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        lastUpdated={lastUpdated}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode(v => !v)}
      />

      {/* Main content */}
      <main style={{
        marginLeft: 190,
        marginRight: mainRight,
        paddingTop: 56,
        padding: '72px 20px 24px',
        minHeight: '100vh',
        transition: 'margin-right 0.3s cubic-bezier(0.22,1,0.36,1)',
      }}>

        {/* Page fade container */}
        <div key={activeNav === 'history' ? 'overview' : activeNav}
          style={{ animation: 'fadeInPage 0.25s ease-out both' }}>

          {/* ── Overview ── */}
          {(activeNav === 'overview' || activeNav === 'history') && (
            <OverviewPage
              filteredData={filteredData}
              metrics={metrics}
              insights={insights}
              highlightedStock={highlightedStock}
              onLegendClick={sym => setHighlightedStock(p => p === sym ? null : sym)}
              onStockCardClick={sym => setHighlightedStock(p => p === sym ? null : sym)}
              darkMode={darkMode}
            />
          )}

          {/* ── Market Analysis ── */}
          {activeNav === 'market' && (
            <MarketAnalysisPage
              data={dashboardData}
              metrics={metrics}
              filteredData={filteredData}
              darkMode={darkMode}
            />
          )}

          {/* ── Portfolio Risk ── */}
          {activeNav === 'risk' && (
            <PortfolioRiskPage
              data={dashboardData}
              metrics={metrics}
              darkMode={darkMode}
            />
          )}
        </div>

        {/* Footer */}
        {lastUpdated && (
          <div style={{ textAlign: 'center', fontSize: 11, color: '#64748b', marginTop: 20 }}>
            ⚡ Last updated: <strong>{lastUpdated.toLocaleTimeString()}</strong>
            &nbsp;· Auto-refreshes every {REFRESH_INTERVAL / 1000}s from <code>/output.json</code>
          </div>
        )}
      </main>

      {/* Asset History right panel (always mounted, CSS slide) */}
      <HistorySidebar
        filteredData={filteredData}
        darkMode={darkMode}
        isOpen={historyOpen}
        onClose={() => setActiveNav('overview')}
      />

      <style>{`@keyframes fadeInPage { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }`}</style>
    </div>
  );
}
