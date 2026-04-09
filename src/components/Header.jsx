import React, { useState, useRef, useEffect } from 'react';

const NOTIF_DATA = [
  { id: 1, type: 'bull', text: 'AAPL crossed $260 – Bullish breakout signal',     time: '2m ago',  read: false },
  { id: 2, type: 'bear', text: 'GOOG volatility spike detected (+1.8%)',          time: '9m ago',  read: false },
  { id: 3, type: 'info', text: 'Portfolio rebalanced — Trust Score: 0.84',        time: '18m ago', read: true  },
  { id: 4, type: 'info', text: 'Auto-refresh: output.json updated successfully',  time: '25m ago', read: true  },
];

const NOTIF_DOT = { bull: '#10b981', bear: '#ef4444', info: '#3b82f6' };

export default function Header({
  symbols, selectedSymbols, onSymbolToggle,
  dateRange, onDateRangeChange,
  lastUpdated, darkMode, onToggleDark,
}) {
  const [search, setSearch]           = useState('');
  const [showNotif, setShowNotif]     = useState(false);
  const [notifications, setNotifs]    = useState(NOTIF_DATA);
  const notifRef                      = useRef(null);
  const unread                        = notifications.filter(n => !n.read).length;

  /* Close on outside click */
  useEffect(() => {
    function h(e) { if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotif(false); }
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const markAll = () => setNotifs(n => n.map(x => ({ ...x, read: true })));
  const markOne = (id) => setNotifs(n => n.map(x => x.id === id ? { ...x, read: true } : x));

  /* ── theme ── */
  const hdrBg  = darkMode ? '#1e293b' : '#ffffff';
  const hdrBdr = darkMode ? '#334155' : '#e2e8f0';
  const inpBg  = darkMode ? '#0f172a' : '#f8fafc';
  const inpBdr = darkMode ? '#334155' : '#e2e8f0';
  const inpClr = darkMode ? '#e2e8f0' : '#334155';
  const symIn  = darkMode ? { bg: '#334155', clr: '#94a3b8', bdr: '#475569' }
                           : { bg: '#f8fafc', clr: '#64748b', bdr: '#e2e8f0' };
  const iconBg = darkMode ? '#334155' : '#f1f5f9';
  const iconClr = darkMode ? '#94a3b8' : '#64748b';

  return (
    <header style={{
      position: 'fixed', top: 0, left: 190, right: 0, height: 56,
      background: hdrBg, borderBottom: `1px solid ${hdrBdr}`,
      display: 'flex', alignItems: 'center', padding: '0 20px',
      zIndex: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
      transition: 'background 0.25s, border-color 0.25s',
      gap: 12,
    }}>

      {/* ── Search ── */}
      <div style={{ position: 'relative', maxWidth: 240, flex: '0 0 240px' }}>
        <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', fontSize: 13, color: '#94a3b8' }}>🔍</span>
        <input
          type="text" placeholder="Search symbols..."
          value={search} onChange={e => setSearch(e.target.value)}
          style={{
            width: '100%', paddingLeft: 32, paddingRight: 12, paddingTop: 6, paddingBottom: 6,
            fontSize: 13, background: inpBg, border: `1px solid ${inpBdr}`,
            borderRadius: 8, color: inpClr, outline: 'none',
            transition: 'border-color 0.15s, background 0.25s',
            boxSizing: 'border-box',
          }}
          onFocus={e => e.currentTarget.style.borderColor = '#3b82f6'}
          onBlur={e  => e.currentTarget.style.borderColor = inpBdr}
        />
      </div>

      {/* ── Date range ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ fontSize: 11, fontWeight: 600, color: '#94a3b8' }}>From:</span>
        <input
          type="date" value={dateRange.start}
          onChange={e => onDateRangeChange({ ...dateRange, start: e.target.value })}
          style={{ fontSize: 11, border: `1px solid ${inpBdr}`, borderRadius: 6, padding: '5px 8px', background: inpBg, color: inpClr, outline: 'none', cursor: 'pointer', transition: 'border-color 0.15s, background 0.25s' }}
        />
        <span style={{ fontSize: 11, fontWeight: 600, color: '#94a3b8' }}>To:</span>
        <input
          type="date" value={dateRange.end}
          onChange={e => onDateRangeChange({ ...dateRange, end: e.target.value })}
          style={{ fontSize: 11, border: `1px solid ${inpBdr}`, borderRadius: 6, padding: '5px 8px', background: inpBg, color: inpClr, outline: 'none', cursor: 'pointer', transition: 'border-color 0.15s, background 0.25s' }}
        />
      </div>

      {/* ── Symbol pills ── */}
      <div style={{ display: 'flex', gap: 5 }}>
        {symbols.map(sym => {
          const active = selectedSymbols.includes(sym);
          return (
            <button
              key={sym} onClick={() => onSymbolToggle(sym)}
              style={{
                padding: '4px 10px', borderRadius: 6, fontSize: 11, fontWeight: 700,
                border: '1px solid', cursor: 'pointer',
                background: active ? '#1d4ed8' : symIn.bg,
                color: active ? '#fff' : symIn.clr,
                borderColor: active ? '#1d4ed8' : symIn.bdr,
                transition: 'background 0.15s, color 0.15s, border-color 0.15s',
              }}
            >
              {sym}
            </button>
          );
        })}
      </div>

      {/* ── Live indicator ── */}
      {lastUpdated && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginLeft: 4 }}>
          <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#22c55e', display: 'inline-block', animation: 'pulse-dot 1.5s infinite' }} />
          <span style={{ fontSize: 11, color: '#94a3b8' }}>Live</span>
        </div>
      )}

      <div style={{ flex: 1 }} />

      {/* ── Notification Bell ── */}
      <div style={{ position: 'relative' }} ref={notifRef}>
        <button
          onClick={() => setShowNotif(v => !v)}
          style={{
            width: 34, height: 34, borderRadius: 8, border: 'none', cursor: 'pointer',
            background: showNotif ? iconBg : 'transparent',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            position: 'relative', transition: 'background 0.15s',
          }}
          onMouseEnter={e => e.currentTarget.style.background = iconBg}
          onMouseLeave={e => e.currentTarget.style.background = showNotif ? iconBg : 'transparent'}
        >
          <span style={{ fontSize: 17 }}>🔔</span>
          {unread > 0 && (
            <span style={{
              position: 'absolute', top: 4, right: 4, width: 15, height: 15,
              background: '#ef4444', color: '#fff', fontSize: 8, fontWeight: 700,
              borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              {unread}
            </span>
          )}
        </button>

        {/* Dropdown */}
        <div style={{
          position: 'absolute', top: 42, right: 0, width: 300,
          background: hdrBg, border: `1px solid ${hdrBdr}`,
          borderRadius: 12, boxShadow: '0 8px 30px rgba(0,0,0,0.15)',
          overflow: 'hidden', zIndex: 50,
          transform: showNotif ? 'translateY(0) scale(1)' : 'translateY(-8px) scale(0.97)',
          opacity: showNotif ? 1 : 0,
          pointerEvents: showNotif ? 'auto' : 'none',
          transition: 'transform 0.2s, opacity 0.2s',
          transformOrigin: 'top right',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderBottom: `1px solid ${hdrBdr}` }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: darkMode ? '#f1f5f9' : '#1e293b' }}>
              Notifications {unread > 0 && <span style={{ background: '#ef4444', color: '#fff', fontSize: 10, padding: '1px 6px', borderRadius: 10, marginLeft: 4 }}>{unread}</span>}
            </span>
            <button onClick={markAll} style={{ fontSize: 11, color: '#3b82f6', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>
              Mark all read
            </button>
          </div>
          <div style={{ maxHeight: 260, overflowY: 'auto' }}>
            {notifications.map(n => (
              <div
                key={n.id} onClick={() => markOne(n.id)}
                style={{
                  display: 'flex', alignItems: 'flex-start', gap: 10,
                  padding: '11px 16px', borderBottom: `1px solid ${hdrBdr}`,
                  background: !n.read ? (darkMode ? 'rgba(59,130,246,0.06)' : 'rgba(239,246,255,0.7)') : 'transparent',
                  cursor: 'pointer', transition: 'background 0.15s',
                }}
                onMouseEnter={e => e.currentTarget.style.background = darkMode ? '#273549' : '#f8fafc'}
                onMouseLeave={e => e.currentTarget.style.background = !n.read ? (darkMode ? 'rgba(59,130,246,0.06)' : 'rgba(239,246,255,0.7)') : 'transparent'}
              >
                <span style={{ width: 7, height: 7, borderRadius: '50%', background: NOTIF_DOT[n.type], marginTop: 4, flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12, color: darkMode ? '#cbd5e1' : '#334155', lineHeight: 1.5 }}>{n.text}</div>
                  <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>{n.time}</div>
                </div>
                {!n.read && <span style={{ width: 6, height: 6, background: '#3b82f6', borderRadius: '50%', marginTop: 5, flexShrink: 0 }} />}
              </div>
            ))}
          </div>
          <div style={{ padding: '10px 16px', textAlign: 'center', borderTop: `1px solid ${hdrBdr}` }}>
            <button style={{ fontSize: 11, color: '#3b82f6', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>View all notifications →</button>
          </div>
        </div>
      </div>

      {/* ── Dark mode toggle ── */}
      <button
        onClick={onToggleDark}
        title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        style={{
          width: 34, height: 34, borderRadius: 8, border: 'none', cursor: 'pointer',
          background: darkMode ? 'rgba(250,204,21,0.15)' : 'transparent',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 17, transition: 'background 0.2s, transform 0.2s',
        }}
        onMouseEnter={e => { e.currentTarget.style.background = darkMode ? 'rgba(250,204,21,0.25)' : iconBg; e.currentTarget.style.transform = 'rotate(12deg)'; }}
        onMouseLeave={e => { e.currentTarget.style.background = darkMode ? 'rgba(250,204,21,0.15)' : 'transparent'; e.currentTarget.style.transform = 'rotate(0deg)'; }}
      >
        {darkMode ? '☀️' : '🌙'}
      </button>

      {/* ── Profile ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingLeft: 12, borderLeft: `1px solid ${hdrBdr}` }}>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: darkMode ? '#e2e8f0' : '#1e293b' }}>Senior Analyst</div>
          <div style={{ fontSize: 10, color: '#94a3b8' }}>Global Equity Desk</div>
        </div>
        <div style={{
          width: 32, height: 32, borderRadius: '50%', fontSize: 11, fontWeight: 700,
          background: darkMode ? '#334155' : '#e2e8f0', color: darkMode ? '#94a3b8' : '#64748b',
          border: `2px solid ${darkMode ? '#475569' : '#cbd5e1'}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>SA</div>
      </div>
    </header>
  );
}
