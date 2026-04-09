import React, { useState, useEffect, useRef } from 'react';

const MESSAGES = [
  { text: 'Fetching market data…',        icon: '📊' },
  { text: 'Running EDA analysis…',         icon: '🔬' },
  { text: 'Engineering features…',         icon: '⚙️' },
  { text: 'Training prediction model…',    icon: '🧠' },
  { text: 'Evaluating risk profiles…',     icon: '⚠️' },
  { text: 'Optimizing portfolio weights…', icon: '📐' },
  { text: 'Checking rebalancer drift…',    icon: '⚖️' },
  { text: 'Computing trust score…',        icon: '🛡️' },
  { text: 'Generating AI insights…',       icon: '💬' },
  { text: 'Finalizing allocation…',        icon: '✅' },
];

/* Inline SVG animated robot */
function Robot() {
  return (
    <div style={{ width: 120, height: 120, position: 'relative' }}>
      <svg viewBox="0 0 120 120" style={{ width: '100%', height: '100%' }}>
        {/* Antenna */}
        <line x1="60" y1="18" x2="60" y2="8" stroke="#60a5fa" strokeWidth="2.5" strokeLinecap="round">
          <animate attributeName="y2" values="8;5;8" dur="1.2s" repeatCount="indefinite" />
        </line>
        <circle cx="60" cy="6" r="3.5" fill="#3b82f6">
          <animate attributeName="r" values="3.5;5;3.5" dur="1.2s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="1;0.5;1" dur="1.2s" repeatCount="indefinite" />
        </circle>

        {/* Head */}
        <rect x="30" y="18" width="60" height="44" rx="14" fill="#1e293b" stroke="#3b82f6" strokeWidth="2" />

        {/* Eyes */}
        <circle cx="45" cy="38" r="7" fill="#0f172a" stroke="#334155" strokeWidth="1" />
        <circle cx="75" cy="38" r="7" fill="#0f172a" stroke="#334155" strokeWidth="1" />
        <circle cx="45" cy="38" r="3.5" fill="#60a5fa">
          <animate attributeName="cx" values="44;46;44" dur="2.5s" repeatCount="indefinite" />
        </circle>
        <circle cx="75" cy="38" r="3.5" fill="#60a5fa">
          <animate attributeName="cx" values="74;76;74" dur="2.5s" repeatCount="indefinite" />
        </circle>

        {/* Mouth */}
        <rect x="42" y="50" width="36" height="4" rx="2" fill="#334155">
          <animate attributeName="width" values="36;28;36" dur="1.8s" repeatCount="indefinite" />
          <animate attributeName="x" values="42;46;42" dur="1.8s" repeatCount="indefinite" />
        </rect>

        {/* Body */}
        <rect x="34" y="66" width="52" height="30" rx="8" fill="#1e293b" stroke="#3b82f6" strokeWidth="1.5" />

        {/* Chest light */}
        <circle cx="60" cy="80" r="5" fill="#3b82f6" opacity="0.6">
          <animate attributeName="opacity" values="0.3;0.9;0.3" dur="1.5s" repeatCount="indefinite" />
          <animate attributeName="r" values="4;6;4" dur="1.5s" repeatCount="indefinite" />
        </circle>

        {/* Arms */}
        <rect x="18" y="70" width="14" height="6" rx="3" fill="#334155">
          <animateTransform attributeName="transform" type="rotate" values="-5 25 73;5 25 73;-5 25 73" dur="1s" repeatCount="indefinite" />
        </rect>
        <rect x="88" y="70" width="14" height="6" rx="3" fill="#334155">
          <animateTransform attributeName="transform" type="rotate" values="5 95 73;-5 95 73;5 95 73" dur="1s" repeatCount="indefinite" />
        </rect>

        {/* Legs */}
        <rect x="42" y="98" width="10" height="14" rx="4" fill="#334155">
          <animateTransform attributeName="transform" type="translate" values="0 0;0 -3;0 0" dur="0.6s" repeatCount="indefinite" />
        </rect>
        <rect x="68" y="98" width="10" height="14" rx="4" fill="#334155">
          <animateTransform attributeName="transform" type="translate" values="0 -3;0 0;0 -3" dur="0.6s" repeatCount="indefinite" />
        </rect>
      </svg>
    </div>
  );
}

/* Pulsing ring behind the robot */
function PulseRings() {
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {[0, 1, 2].map(i => (
        <div key={i} style={{
          position: 'absolute',
          width: 160 + i * 50, height: 160 + i * 50,
          borderRadius: '50%',
          border: '1.5px solid rgba(59,130,246,0.12)',
          animation: `pulseRing ${2 + i * 0.5}s ease-out infinite`,
          animationDelay: `${i * 0.5}s`,
        }} />
      ))}
    </div>
  );
}

export default function AnalyzingScreen() {
  const [msgIdx, setMsgIdx] = useState(0);
  const [dots,   setDots]   = useState('');
  const [progress, setProgress] = useState(0);

  // Cycle messages
  useEffect(() => {
    const id = setInterval(() => {
      setMsgIdx(prev => (prev + 1) % MESSAGES.length);
    }, 1800);
    return () => clearInterval(id);
  }, []);

  // Animate dots
  useEffect(() => {
    const id = setInterval(() => setDots(d => d.length >= 3 ? '' : d + '.'), 400);
    return () => clearInterval(id);
  }, []);

  // Fake progress (pipeline usually takes 10–30s)
  useEffect(() => {
    const id = setInterval(() => {
      setProgress(prev => {
        if (prev >= 92) return prev; // hold at 92, jump to 100 when API returns
        return prev + Math.random() * 3;
      });
    }, 600);
    return () => clearInterval(id);
  }, []);

  const msg = MESSAGES[msgIdx];

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      fontFamily: "'Inter', sans-serif",
    }}>
      {/* Robot + rings */}
      <div style={{ position: 'relative', width: 300, height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
        <PulseRings />
        <div style={{ animation: 'robotBounce 1.2s ease-in-out infinite' }}>
          <Robot />
        </div>
      </div>

      {/* Message */}
      <div style={{
        fontSize: 18, fontWeight: 600, color: '#e2e8f0',
        display: 'flex', alignItems: 'center', gap: 10,
        minHeight: 32, transition: 'opacity 0.3s',
      }}
        key={msgIdx}
      >
        <span style={{ fontSize: 22 }}>{msg.icon}</span>
        <span style={{ animation: 'fadeWord 1.8s ease-out' }}>{msg.text}{dots}</span>
      </div>

      {/* Progress bar */}
      <div style={{ width: 320, marginTop: 28 }}>
        <div style={{ height: 5, borderRadius: 4, background: 'rgba(51,65,85,0.5)', overflow: 'hidden' }}>
          <div style={{
            height: '100%', borderRadius: 4,
            background: 'linear-gradient(90deg, #3b82f6, #8b5cf6)',
            width: `${progress}%`,
            transition: 'width 0.5s ease',
          }} />
        </div>
        <div style={{ textAlign: 'center', fontSize: 11, color: '#475569', marginTop: 8, fontWeight: 600 }}>
          Pipeline running — {Math.round(progress)}%
        </div>
      </div>

      {/* Footer */}
      <div style={{ position: 'fixed', bottom: 28, fontSize: 11, color: '#334155' }}>
        Please wait while GrowAI processes your request
      </div>

      <style>{`
        @keyframes robotBounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }
        @keyframes pulseRing {
          0% { transform: scale(0.8); opacity: 0.6; }
          100% { transform: scale(1.3); opacity: 0; }
        }
        @keyframes fadeWord {
          0% { opacity: 0; transform: translateY(6px); }
          20% { opacity: 1; transform: translateY(0); }
          100% { opacity: 1; }
        }
      `}</style>
    </div>
  );
}
