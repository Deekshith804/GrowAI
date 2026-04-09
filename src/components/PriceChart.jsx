import React, { useState, useMemo } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { buildChartData } from '../utils/calculations';

const STOCK_COLORS = {
  AAPL: '#3b82f6',
  GOOG: '#22c55e',
  MSFT: '#a855f7',
  AMZN: '#f59e0b',
  TSLA: '#ef4444',
};

const CustomTooltip = ({ active, payload, label, darkMode }) => {
  if (active && payload?.length) {
    return (
      <div className={`shadow-xl border rounded-xl p-3 text-xs transition-colors
        ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
        <div className={`font-semibold mb-2 ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>{label}</div>
        {payload.map(entry => (
          <div key={entry.dataKey} className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
            <span className={darkMode ? 'text-slate-400' : 'text-slate-500'}>{entry.dataKey}:</span>
            <span className={`font-semibold ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}>${entry.value?.toFixed(2)}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

const CustomLegend = ({ payload, hiddenLines, onToggle, darkMode }) => {
  if (!payload) return null;
  return (
    <div className="flex items-center justify-center gap-6 mt-2">
      {payload.map(entry => (
        <button
          key={entry.dataKey}
          onClick={() => onToggle(entry.dataKey)}
          className={`flex items-center gap-1.5 text-xs font-medium transition-opacity ${hiddenLines.includes(entry.dataKey) ? 'opacity-30' : 'opacity-100'}`}
        >
          <div className="w-8 h-0.5" style={{ backgroundColor: entry.color, borderStyle: entry.type === 'dashed' ? 'dashed' : 'solid' }} />
          <span className={darkMode ? 'text-slate-400' : 'text-slate-600'}>{entry.value}</span>
        </button>
      ))}
    </div>
  );
};

export default function PriceChart({ filteredData, metrics, highlightedStock, onLegendClick, darkMode }) {
  const [hiddenLines, setHiddenLines] = useState([]);
  const [viewMode, setViewMode] = useState('FULL');

  const chartData = useMemo(() => buildChartData(filteredData), [filteredData]);
  const symbols = filteredData?.symbols || [];

  const sampledData = useMemo(() => {
    if (chartData.length <= 60) return chartData;
    const step = Math.floor(chartData.length / 60);
    return chartData.filter((_, i) => i % step === 0 || i === chartData.length - 1);
  }, [chartData]);

  const toggleLine = (key) => {
    setHiddenLines(prev => prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]);
    onLegendClick?.(key);
  };

  const legendPayload = symbols.map(sym => {
    const m = metrics?.stockMetrics?.[sym];
    const trend = m?.trend === 'bullish' ? 'Bullish' : 'Bearish';
    return { value: `${sym} (${trend})`, dataKey: sym, color: STOCK_COLORS[sym] || '#6366f1', type: m?.trend === 'bearish' ? 'dashed' : 'line' };
  });

  const subtitle = symbols.length >= 2
    ? `Comparison of ${symbols[0]} vs ${symbols[1]} over 1Y duration`
    : `${symbols[0] || ''} price trends over 1Y duration`;

  const bg      = darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100';
  const titleC  = darkMode ? 'text-slate-100' : 'text-slate-800';
  const subC    = darkMode ? 'text-slate-500' : 'text-slate-400';
  const tickC   = darkMode ? '#64748b' : '#94a3b8';
  const gridC   = darkMode ? '#1e293b' : '#f1f5f9';
  const btnA    = darkMode ? 'bg-blue-700 text-white' : 'bg-blue-700 text-white';
  const btnI    = darkMode ? 'bg-slate-700 text-slate-300 hover:bg-slate-600' : 'bg-slate-100 text-slate-500 hover:bg-slate-200';

  return (
    <div className={`rounded-xl shadow-sm border p-5 flex flex-col transition-colors ${bg}`}>
      <div className="flex items-start justify-between mb-1">
        <div>
          <div className={`text-base font-bold ${titleC}`}>Closing Price Trends</div>
          <div className={`text-xs mt-0.5 ${subC}`}>{subtitle}</div>
        </div>
        <div className="flex gap-1.5">
          {['FULL', '6M', '3M', '1M'].map(mode => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors
                ${viewMode === mode ? btnA : btnI}`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1" style={{ height: 260 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={sampledData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridC} />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 10, fill: tickC }}
              tickLine={false}
              axisLine={false}
              interval={Math.floor(sampledData.length / 6)}
            />
            <YAxis
              tick={{ fontSize: 10, fill: tickC }}
              tickLine={false}
              axisLine={false}
              tickFormatter={v => `$${v}`}
              domain={['auto', 'auto']}
            />
            <Tooltip content={<CustomTooltip darkMode={darkMode} />} />
            {symbols.map(sym => {
              const m = metrics?.stockMetrics?.[sym];
              const isBearish = m?.trend === 'bearish';
              const isHighlighted = !highlightedStock || highlightedStock === sym;
              return (
                <Line
                  key={sym}
                  type="monotone"
                  dataKey={sym}
                  stroke={STOCK_COLORS[sym] || '#6366f1'}
                  strokeWidth={isHighlighted ? 2.5 : 1}
                  dot={false}
                  strokeDasharray={isBearish ? '5 3' : undefined}
                  hide={hiddenLines.includes(sym)}
                  opacity={isHighlighted ? 1 : 0.3}
                  animationDuration={600}
                />
              );
            })}
            <Legend content={<CustomLegend hiddenLines={hiddenLines} onToggle={toggleLine} darkMode={darkMode} />} payload={legendPayload} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export { STOCK_COLORS };
