import React, { useState, useMemo } from 'react';
import { buildTableRows } from '../utils/calculations';

const SYMBOL_COLORS = {
  AAPL: 'bg-blue-500',
  GOOG: 'bg-green-500',
  MSFT: 'bg-purple-500',
  AMZN: 'bg-orange-500',
};

const PAGE_SIZE = 7;

export default function HistorySidebar({ filteredData, darkMode, isOpen, onClose }) {
  const [filterSymbol, setFilterSymbol] = useState('ALL');
  const [sortKey,  setSortKey]  = useState('date');
  const [sortDir,  setSortDir]  = useState('desc');
  const [page,     setPage]     = useState(1);

  const rawRows = useMemo(() => buildTableRows(filteredData), [filteredData]);
  const symbols = ['ALL', ...new Set(rawRows.map(r => r.symbol))];

  const filtered = useMemo(() =>
    filterSymbol === 'ALL' ? rawRows : rawRows.filter(r => r.symbol === filterSymbol),
    [rawRows, filterSymbol]
  );

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      let av = a[sortKey], bv = b[sortKey];
      if (typeof av === 'string') { av = av.toLowerCase(); bv = bv.toLowerCase(); }
      if (av < bv) return sortDir === 'asc' ? -1 : 1;
      if (av > bv) return sortDir === 'asc' ?  1 : -1;
      return 0;
    });
  }, [filtered, sortKey, sortDir]);

  const totalPages  = Math.ceil(sorted.length / PAGE_SIZE);
  const paginated   = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleSort = (key) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
    setPage(1);
  };

  // ── theme tokens ──
  const bg       = darkMode ? '#1e293b' : '#ffffff';
  const borderC  = darkMode ? '#334155' : '#e2e8f0';
  const titleC   = darkMode ? '#f1f5f9' : '#1e293b';
  const subC     = darkMode ? '#64748b' : '#94a3b8';
  const rowBg    = darkMode ? '#1e293b' : '#ffffff';
  const rowBdr   = darkMode ? '#334155' : '#f1f5f9';
  const rowHov   = darkMode ? '#273549' : '#f8fafc';
  const muted    = darkMode ? '#94a3b8' : '#64748b';
  const valC     = darkMode ? '#cbd5e1' : '#475569';
  const pillAct  = 'background:#1d4ed8;color:#fff;border-color:#1d4ed8';
  const pillIn   = darkMode ? 'background:#334155;color:#94a3b8;border-color:#475569' : 'background:#f8fafc;color:#64748b;border-color:#e2e8f0';

  return (
    <>
      {/* Backdrop (only on mobile-ish, but adds subtle dim) */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed', inset: 0, zIndex: 29,
          background: 'rgba(0,0,0,0.18)',
          opacity: isOpen ? 1 : 0,
          pointerEvents: isOpen ? 'auto' : 'none',
          transition: 'opacity 0.28s',
        }}
      />

      {/* ── Sidebar Panel ── */}
      <aside
        style={{
          position: 'fixed',
          top: 56,   /* below header */
          right: 0,
          width: 360,
          height: 'calc(100vh - 56px)',
          background: bg,
          borderLeft: `1px solid ${borderC}`,
          display: 'flex',
          flexDirection: 'column',
          zIndex: 30,
          boxShadow: isOpen ? '-4px 0 24px rgba(0,0,0,0.12)' : 'none',
          transform: isOpen ? 'translateX(0)' : 'translateX(100%)',
          transition: 'transform 0.3s cubic-bezier(0.22,1,0.36,1), box-shadow 0.3s, background 0.25s, border-color 0.25s',
          willChange: 'transform',
        }}
      >
        {/* ── Header ── */}
        <div style={{ padding: '16px 20px', borderBottom: `1px solid ${borderC}`, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: titleC }}>Asset History Log</div>
            <div style={{ fontSize: 11, color: subC, marginTop: 2 }}>
              {rawRows.length} recent session entries · live data
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              width: 28, height: 28, borderRadius: 8, border: `1px solid ${borderC}`,
              background: 'transparent', cursor: 'pointer', color: subC,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 14, transition: 'background 0.15s',
            }}
            onMouseEnter={e => e.currentTarget.style.background = darkMode ? '#334155' : '#f1f5f9'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
          >
            ✕
          </button>
        </div>

        {/* ── Filters / Sort ── */}
        <div style={{ padding: '10px 20px', borderBottom: `1px solid ${borderC}`, display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          {symbols.map(sym => {
            const active = filterSymbol === sym;
            return (
              <button
                key={sym}
                onClick={() => { setFilterSymbol(sym); setPage(1); }}
                style={{
                  padding: '3px 10px', borderRadius: 6, fontSize: 11, fontWeight: 600,
                  border: '1px solid', cursor: 'pointer',
                  background: active ? '#1d4ed8' : (darkMode ? '#334155' : '#f8fafc'),
                  color: active ? '#fff' : (darkMode ? '#94a3b8' : '#64748b'),
                  borderColor: active ? '#1d4ed8' : (darkMode ? '#475569' : '#e2e8f0'),
                  transition: 'background 0.15s, color 0.15s',
                }}
              >
                {sym}
              </button>
            );
          })}
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 4 }}>
            {[{ k: 'date', l: 'Date' }, { k: 'close', l: 'Price' }].map(({ k, l }) => (
              <button
                key={k}
                onClick={() => handleSort(k)}
                style={{
                  padding: '3px 8px', borderRadius: 6, fontSize: 10, fontWeight: 600,
                  border: '1px solid', cursor: 'pointer',
                  background: sortKey === k ? '#1d4ed8' : (darkMode ? '#334155' : '#f8fafc'),
                  color: sortKey === k ? '#fff' : (darkMode ? '#94a3b8' : '#64748b'),
                  borderColor: sortKey === k ? '#1d4ed8' : (darkMode ? '#475569' : '#e2e8f0'),
                  transition: 'background 0.15s',
                }}
              >
                {l} {sortKey === k ? (sortDir === 'asc' ? '↑' : '↓') : ''}
              </button>
            ))}
          </div>
        </div>

        {/* ── Rows ── */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '10px 12px' }}>
          {paginated.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: subC, fontSize: 13 }}>No records found</div>
          ) : paginated.map((row) => {
            const isGain   = row.close >= row.open;
            const isBull   = row.trend === 'BULLISH';
            const pctChg   = ((row.close - row.open) / row.open) * 100;

            return (
              <div
                key={row.id}
                style={{
                  background: rowBg, border: `1px solid ${rowBdr}`,
                  borderRadius: 12, padding: '12px 14px', marginBottom: 8,
                  transition: 'background 0.15s, box-shadow 0.15s',
                  cursor: 'default',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = rowHov; e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.06)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = rowBg;  e.currentTarget.style.boxShadow = 'none'; }}
              >
                {/* Row top: symbol + date + trend badge */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: SYMBOL_COLORS[row.symbol] ? ({'bg-blue-500':'#3b82f6','bg-green-500':'#22c55e'}[SYMBOL_COLORS[row.symbol]] || '#6366f1') : '#94a3b8' }} />
                    <span style={{ fontSize: 13, fontWeight: 700, color: titleC }}>{row.symbol}</span>
                    <span style={{ fontSize: 11, color: subC }}>{row.date}</span>
                  </div>
                  <span style={{
                    fontSize: 9, fontWeight: 700, padding: '2px 7px', borderRadius: 4, letterSpacing: '0.05em', textTransform: 'uppercase',
                    background: isBull ? (darkMode ? 'rgba(16,185,129,0.15)' : '#d1fae5') : (darkMode ? 'rgba(245,158,11,0.15)' : '#fef3c7'),
                    color: isBull ? (darkMode ? '#34d399' : '#065f46') : (darkMode ? '#fbbf24' : '#92400e'),
                  }}>
                    {row.trend}
                  </span>
                </div>

                {/* Price grid */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 10 }}>
                  {[
                    { label: 'Open',  val: `$${row.open.toFixed(2)}`,  colored: false },
                    { label: 'Close', val: `$${row.close.toFixed(2)}`, colored: true  },
                    { label: 'High',  val: `$${row.high.toFixed(2)}`,  colored: false },
                  ].map(({ label, val, colored }) => (
                    <div key={label}>
                      <div style={{ fontSize: 9, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: subC, marginBottom: 2 }}>{label}</div>
                      <div style={{ fontSize: 12, fontWeight: colored ? 700 : 600, color: colored ? (isGain ? '#10b981' : '#ef4444') : valC }}>{val}</div>
                    </div>
                  ))}
                </div>

                {/* Change bar */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: 9, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: subC }}>Session Δ</span>
                    <span style={{ fontSize: 10, fontWeight: 700, color: isGain ? '#10b981' : '#ef4444' }}>
                      {isGain ? '+' : ''}{pctChg.toFixed(2)}%
                    </span>
                  </div>
                  <div style={{ height: 4, borderRadius: 4, background: darkMode ? '#334155' : '#f1f5f9', overflow: 'hidden' }}>
                    <div style={{
                      height: '100%', borderRadius: 4,
                      width: `${Math.min(Math.abs(pctChg) * 20, 100)}%`,
                      background: isGain ? '#10b981' : '#ef4444',
                      transition: 'width 0.5s ease',
                    }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* ── Pagination ── */}
        <div style={{
          padding: '10px 20px', borderTop: `1px solid ${borderC}`,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <span style={{ fontSize: 10, color: subC }}>
            {sorted.length > 0
              ? `${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, sorted.length)} of ${sorted.length}`
              : '0 records'}
          </span>
          <div style={{ display: 'flex', gap: 4 }}>
            {['←', ...Array.from({ length: Math.min(totalPages, 4) }, (_, i) => i + 1), '→'].map((btn, idx) => {
              const isArrow = btn === '←' || btn === '→';
              const isNum   = !isArrow;
              const isCurr  = isNum && btn === page;
              const disabled = (btn === '←' && page === 1) || (btn === '→' && page >= totalPages);
              return (
                <button
                  key={idx}
                  disabled={disabled}
                  onClick={() => {
                    if (btn === '←') setPage(p => Math.max(p - 1, 1));
                    else if (btn === '→') setPage(p => Math.min(p + 1, totalPages));
                    else setPage(btn);
                  }}
                  style={{
                    minWidth: 26, height: 26, padding: '0 6px', borderRadius: 6,
                    fontSize: 10, fontWeight: 600, cursor: disabled ? 'not-allowed' : 'pointer',
                    background: isCurr ? '#1d4ed8' : (darkMode ? '#334155' : '#f1f5f9'),
                    color: isCurr ? '#fff' : (darkMode ? '#94a3b8' : '#64748b'),
                    border: `1px solid ${isCurr ? '#1d4ed8' : (darkMode ? '#475569' : '#e2e8f0')}`,
                    opacity: disabled ? 0.4 : 1,
                    transition: 'background 0.15s',
                  }}
                >
                  {btn}
                </button>
              );
            })}
          </div>
        </div>
      </aside>
    </>
  );
}
