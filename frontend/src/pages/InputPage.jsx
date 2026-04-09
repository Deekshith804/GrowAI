import React, { useState } from 'react';

const RISK_OPTIONS  = ['low', 'medium', 'high'];
const DURATION_OPTIONS = [
  { value: '3mo', label: '3 Months' },
  { value: '6mo', label: '6 Months' },
  { value: '1y',  label: '1 Year'   },
];
const SYMBOLS = ['AAPL', 'MSFT', 'GOOG'];
const SYMBOL_META = {
  AAPL: { name: 'Apple Inc.',       color: '#3b82f6', icon: '' },
  MSFT: { name: 'Microsoft Corp.',  color: '#a855f7', icon: '⊞' },
  GOOG: { name: 'Alphabet Inc.',    color: '#22c55e', icon: 'G' },
};

export default function InputPage({ onSubmit }) {
  const [amount,   setAmount]   = useState(100000);
  const [risk,     setRisk]     = useState('medium');
  const [duration, setDuration] = useState('6mo');
  const [loading,  setLoading]  = useState(false);

  const handleRun = () => {
    if (loading) return;
    setLoading(true);
    onSubmit({ amount: Number(amount), risk, duration });
  };

  // ── style tokens ──
  const pageBg     = 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 40%, #0f172a 100%)';
  const cardBg     = 'rgba(30,41,59,0.65)';
  const border     = 'rgba(71,85,105,0.4)';
  const inputBg    = 'rgba(15,23,42,0.7)';
  const accent     = '#3b82f6';

  return (
    <div style={{
      minHeight: '100vh', background: pageBg,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: "'Inter', sans-serif",
    }}>
      {/* Ambient floating orbs */}
      <div style={{ position: 'fixed', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 0 }}>
        <div style={{ position: 'absolute', top: '15%', left: '10%', width: 280, height: 280, borderRadius: '50%', background: 'radial-gradient(circle, rgba(59,130,246,0.10) 0%, transparent 70%)', filter: 'blur(40px)', animation: 'float1 8s ease-in-out infinite' }} />
        <div style={{ position: 'absolute', bottom: '20%', right: '12%', width: 340, height: 340, borderRadius: '50%', background: 'radial-gradient(circle, rgba(139,92,246,0.08) 0%, transparent 70%)', filter: 'blur(50px)', animation: 'float2 10s ease-in-out infinite' }} />
      </div>

      <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 520, padding: '0 20px' }}>

        {/* Branding */}
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800, fontSize: 18, boxShadow: '0 4px 20px rgba(59,130,246,0.35)' }}>SA</div>
            <div>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#f1f5f9', letterSpacing: '-0.02em' }}>Sovereign Architect</div>
              <div style={{ fontSize: 10, fontWeight: 600, color: '#64748b', letterSpacing: '0.15em', textTransform: 'uppercase' }}>Intelligence Suite</div>
            </div>
          </div>
        </div>

        {/* Main card */}
        <div style={{
          background: cardBg, backdropFilter: 'blur(20px)',
          border: `1px solid ${border}`, borderRadius: 20,
          padding: '36px 32px',
          boxShadow: '0 20px 60px rgba(0,0,0,0.35)',
        }}>

          {/* Universe banner */}
          <div style={{
            background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.18)',
            borderRadius: 12, padding: '14px 16px', marginBottom: 28,
          }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: '#60a5fa', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>
              Market Universe · Top Tech Stocks
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              {SYMBOLS.map(sym => (
                <div key={sym} style={{
                  flex: 1, padding: '10px 0', textAlign: 'center',
                  background: 'rgba(15,23,42,0.6)', borderRadius: 10,
                  border: `1px solid ${SYMBOL_META[sym].color}33`,
                }}>
                  <div style={{ fontSize: 16, fontWeight: 800, color: SYMBOL_META[sym].color }}>{sym}</div>
                  <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>{SYMBOL_META[sym].name}</div>
                </div>
              ))}
            </div>
          </div>

          {/* ── Investment Amount ── */}
          <div style={{ marginBottom: 22 }}>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>
              Investment Amount ($)
            </label>
            <input
              type="number" min="1000" step="1000"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              style={{
                width: '100%', boxSizing: 'border-box',
                padding: '14px 16px', borderRadius: 12,
                background: inputBg, border: `1px solid ${border}`,
                color: '#f1f5f9', fontSize: 18, fontWeight: 700,
                outline: 'none', transition: 'border-color 0.2s',
              }}
              onFocus={e => e.target.style.borderColor = accent}
              onBlur={e  => e.target.style.borderColor = border}
            />
          </div>

          {/* ── Risk Level ── */}
          <div style={{ marginBottom: 22 }}>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>
              Risk Level
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              {RISK_OPTIONS.map(r => {
                const active = risk === r;
                const riskColors = { low: '#10b981', medium: '#f59e0b', high: '#ef4444' };
                return (
                  <button
                    key={r} onClick={() => setRisk(r)}
                    style={{
                      flex: 1, padding: '12px 0', borderRadius: 12,
                      border: `1.5px solid ${active ? riskColors[r] : border}`,
                      background: active ? `${riskColors[r]}15` : 'transparent',
                      color: active ? riskColors[r] : '#64748b',
                      fontSize: 13, fontWeight: 700, textTransform: 'capitalize',
                      cursor: 'pointer', transition: 'all 0.2s',
                    }}
                  >
                    {r === 'low' && '🛡️ '}{r === 'medium' && '⚖️ '}{r === 'high' && '🔥 '}
                    {r}
                  </button>
                );
              })}
            </div>
          </div>

          {/* ── Duration ── */}
          <div style={{ marginBottom: 30 }}>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>
              Investment Duration
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              {DURATION_OPTIONS.map(d => {
                const active = duration === d.value;
                return (
                  <button
                    key={d.value} onClick={() => setDuration(d.value)}
                    style={{
                      flex: 1, padding: '12px 0', borderRadius: 12,
                      border: `1.5px solid ${active ? accent : border}`,
                      background: active ? `${accent}15` : 'transparent',
                      color: active ? '#60a5fa' : '#64748b',
                      fontSize: 13, fontWeight: 700,
                      cursor: 'pointer', transition: 'all 0.2s',
                    }}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* ── Run Button ── */}
          <button
            onClick={handleRun}
            disabled={loading}
            style={{
              width: '100%', padding: '16px 0', borderRadius: 14,
              background: loading ? '#334155' : 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
              border: 'none', color: '#fff', fontSize: 15, fontWeight: 700,
              cursor: loading ? 'wait' : 'pointer',
              boxShadow: loading ? 'none' : '0 6px 24px rgba(59,130,246,0.35)',
              transition: 'all 0.25s',
              transform: loading ? 'none' : undefined,
            }}
            onMouseEnter={e => { if (!loading) e.target.style.transform = 'translateY(-1px)'; e.target.style.boxShadow = '0 8px 30px rgba(59,130,246,0.45)'; }}
            onMouseLeave={e => { e.target.style.transform = 'none'; e.target.style.boxShadow = loading ? 'none' : '0 6px 24px rgba(59,130,246,0.35)'; }}
          >
            {loading ? 'Starting Analysis…' : '🚀  Run Analysis'}
          </button>

        </div>

        {/* Footer */}
        <div style={{ textAlign: 'center', marginTop: 24, fontSize: 11, color: '#475569' }}>
          Powered by GrowAI · Deterministic Pipeline · Gemini LLM
        </div>
      </div>

      {/* Keyframes */}
      <style>{`
        @keyframes float1 { 0%,100% { transform: translateY(0) scale(1); } 50% { transform: translateY(-20px) scale(1.05); } }
        @keyframes float2 { 0%,100% { transform: translateY(0) scale(1); } 50% { transform: translateY(15px) scale(0.95); } }
      `}</style>
    </div>
  );
}
