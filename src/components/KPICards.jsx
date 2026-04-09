import React from 'react';
import { getRiskGaugeWidth } from '../utils/calculations';

function KPICard({ label, value, sub, indicator, color, extra, darkMode }) {
  const bg   = darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100';
  const lbl  = darkMode ? 'text-slate-500' : 'text-slate-400';
  const txt  = darkMode ? 'text-slate-100' : 'text-slate-800';
  const subC = darkMode ? 'text-slate-500' : 'text-slate-400';

  return (
    <div className={`rounded-xl shadow-sm border px-5 py-4 flex-1 min-w-0 fade-in-up transition-colors ${bg}`}>
      <div className={`text-[11px] font-semibold uppercase tracking-widest mb-2 ${lbl}`}>{label}</div>
      <div className={`text-2xl font-bold tracking-tight ${color || txt}`}>
        {value}
        {indicator && (
          <span className={`text-sm font-semibold ml-1.5 ${indicator.startsWith('+') ? 'text-emerald-500' : 'text-red-500'}`}>
            {indicator.startsWith('+') ? '↑' : '↓'}{indicator}
          </span>
        )}
      </div>
      {sub && <div className={`text-xs mt-1 ${subC}`}>{sub}</div>}
      {extra}
    </div>
  );
}

function RiskGauge({ level }) {
  const pct = getRiskGaugeWidth(level);
  return (
    <div className="mt-2">
      <div className="flex justify-between text-[10px] text-slate-400 mb-1">
        <span>Low</span>
        <span>High</span>
      </div>
      <div className="relative w-full h-2 rounded-full overflow-hidden bg-slate-200 dark:bg-slate-700">
        <div
          className="absolute left-0 top-0 h-full rounded-full transition-all duration-700"
          style={{
            width: `${pct}%`,
            background: pct < 35 ? '#10b981' : pct < 65 ? '#f59e0b' : '#ef4444',
          }}
        />
      </div>
    </div>
  );
}

export default function KPICards({ metrics, darkMode }) {
  if (!metrics) return null;
  const { investment_amount, portfolioValue, totalPctChange, expectedDailyReturn, risk_level, duration } = metrics;
  const bg   = darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100';
  const txt  = darkMode ? 'text-slate-100' : 'text-slate-800';
  const lbl  = darkMode ? 'text-slate-500' : 'text-slate-400';
  const sub  = darkMode ? 'text-slate-500' : 'text-slate-400';

  const portfolioPct   = totalPctChange >= 0 ? `+${totalPctChange.toFixed(1)}%` : `${totalPctChange.toFixed(1)}%`;
  const dailyReturnStr = expectedDailyReturn >= 0
    ? `+${(expectedDailyReturn * 100).toFixed(2)}%`
    : `${(expectedDailyReturn * 100).toFixed(2)}%`;

  return (
    <div className="flex gap-4 mb-5">
      <KPICard darkMode={darkMode} label="Total Investment"
        value={`₹${investment_amount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`} />

      <KPICard darkMode={darkMode} label="Portfolio Value"
        value={`₹${Math.round(portfolioValue).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`}
        indicator={portfolioPct} />

      <KPICard
        darkMode={darkMode}
        label="Exp. Return (Daily)"
        value={dailyReturnStr}
        color={expectedDailyReturn >= 0 ? 'text-emerald-500' : 'text-red-500'}
        extra={
          <div className="flex gap-1 mt-2">
            {[...Array(5)].map((_, i) => (
              <div key={i} className={`h-1.5 flex-1 rounded-sm ${i < 3 ? 'bg-emerald-500' : darkMode ? 'bg-slate-700' : 'bg-slate-200'}`} />
            ))}
          </div>
        }
      />

      {/* Risk Level */}
      <div className={`rounded-xl shadow-sm border px-5 py-4 flex-1 min-w-0 fade-in-up transition-colors ${bg}`}>
        <div className={`text-[11px] font-semibold uppercase tracking-widest mb-2 ${lbl}`}>Risk Level</div>
        <div className={`text-2xl font-bold capitalize ${txt}`}>{risk_level}</div>
        <RiskGauge level={risk_level} />
      </div>

      {/* Duration */}
      <div className={`rounded-xl shadow-sm border px-5 py-4 flex-1 min-w-0 fade-in-up transition-colors ${bg}`}>
        <div className={`text-[11px] font-semibold uppercase tracking-widest mb-2 ${lbl}`}>Duration</div>
        <div className={`text-2xl font-bold uppercase ${txt}`}>{duration}</div>
        <div className={`text-xs mt-1 ${sub}`}>Horizon</div>
        <div className="text-[11px] text-blue-500 font-semibold mt-1">Status: Active Strategy</div>
      </div>
    </div>
  );
}
