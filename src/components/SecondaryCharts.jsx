import React, { useMemo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, AreaChart, Area,
} from 'recharts';
import { buildVolumeData, buildPortfolioRangeData } from '../utils/calculations';

const VolumeTooltip = ({ active, payload, label, darkMode }) => {
  if (active && payload?.length) {
    return (
      <div className={`shadow-lg border rounded-lg p-2.5 text-xs
        ${darkMode ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-white border-slate-100 text-slate-600'}`}>
        <div className="font-semibold mb-1">{label}</div>
        <div>Volume: <span className="font-bold">{payload[0]?.value}M</span></div>
      </div>
    );
  }
  return null;
};

const RangeTooltip = ({ active, payload, label, darkMode }) => {
  if (active && payload?.length) {
    return (
      <div className={`shadow-lg border rounded-lg p-2.5 text-xs
        ${darkMode ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-white border-slate-100 text-slate-600'}`}>
        <div className="font-semibold mb-1">{label}</div>
        <div>Value: <span className="font-bold">${payload[0]?.value?.toLocaleString?.()}</span></div>
      </div>
    );
  }
  return null;
};

export default function SecondaryCharts({ filteredData, metrics, darkMode }) {
  const volumeData = useMemo(() => buildVolumeData(filteredData), [filteredData]);
  const rangeData  = useMemo(() => buildPortfolioRangeData(filteredData, metrics?.investment_amount || 50000), [filteredData, metrics]);

  const maxHigh = metrics ? Math.max(...Object.values(metrics.stockMetrics).map(m => m.maxHigh)) : 0;
  const minLow  = metrics ? Math.min(...Object.values(metrics.stockMetrics).map(m => m.minLow))  : 0;

  const bg      = darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100';
  const hdrC    = darkMode ? 'text-slate-500' : 'text-slate-500';
  const tickC   = darkMode ? '#475569' : '#94a3b8';
  const gridC   = darkMode ? '#1e293b' : '#f1f5f9';
  const barFill = darkMode ? '#1d4ed8' : '#bfdbfe';
  const lblC    = darkMode ? 'text-slate-500' : 'text-slate-400';
  const valC    = darkMode ? 'text-slate-300' : 'text-slate-700';

  return (
    <div className="flex gap-4">
      {/* Volume */}
      <div className={`rounded-xl shadow-sm border p-4 flex-1 transition-colors ${bg}`}>
        <div className={`text-[11px] font-bold uppercase tracking-widest mb-3 ${hdrC}`}>Volume Distribution</div>
        <div style={{ height: 120 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={volumeData} margin={{ top: 0, right: 0, left: -30, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridC} vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 8, fill: tickC }} tickLine={false} axisLine={false} interval={Math.floor(volumeData.length / 5)} />
              <YAxis tick={{ fontSize: 8, fill: tickC }} tickLine={false} axisLine={false} />
              <Tooltip content={props => <VolumeTooltip {...props} darkMode={darkMode} />} />
              <Bar dataKey="volume" fill={barFill} radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className={`flex justify-between text-[9px] mt-1 font-medium uppercase ${lblC}`}>
          {['LATEST', '-5D', '-10D', '-15D', '-20D', '-25D'].map(l => <span key={l}>{l}</span>)}
        </div>
      </div>

      {/* Portfolio Range */}
      <div className={`rounded-xl shadow-sm border p-4 flex-1 transition-colors ${bg}`}>
        <div className={`text-[11px] font-bold uppercase tracking-widest mb-3 ${hdrC}`}>Portfolio Range (1Y)</div>
        <div style={{ height: 120 }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={rangeData} margin={{ top: 0, right: 0, left: -30, bottom: 0 }}>
              <defs>
                <linearGradient id="portfolioGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#2563eb" stopOpacity={darkMode ? 0.3 : 0.15} />
                  <stop offset="95%" stopColor="#2563eb" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={gridC} vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 8, fill: tickC }} tickLine={false} axisLine={false} interval={Math.floor(rangeData.length / 4)} />
              <YAxis tick={false} tickLine={false} axisLine={false} />
              <Tooltip content={props => <RangeTooltip {...props} darkMode={darkMode} />} />
              <Area type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={2} fill="url(#portfolioGrad)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="flex justify-between mt-2">
          <div>
            <div className={`text-[10px] ${lblC}`}>MAX HIGH</div>
            <div className={`text-sm font-bold ${valC}`}>${maxHigh.toFixed(2)}</div>
          </div>
          <div className="text-right">
            <div className={`text-[10px] ${lblC}`}>MIN LOW</div>
            <div className={`text-sm font-bold ${valC}`}>${minLow.toFixed(2)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
