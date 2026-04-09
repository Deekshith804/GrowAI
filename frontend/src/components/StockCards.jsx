import React from 'react';

const STOCK_LOGOS = {
  AAPL: { label: 'Apple Inc. (AAPL)' },
  GOOG: { label: 'Alphabet Inc. (GOOGL)' },
  MSFT: { label: 'Microsoft Corp. (MSFT)' },
  AMZN: { label: 'Amazon.com (AMZN)' },
};

function AppleLogo({ darkMode }) {
  return (
    <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-white text-sm font-bold
      ${darkMode ? 'bg-slate-600' : 'bg-slate-800'}`}>
      
    </div>
  );
}

function GoogleLogo() {
  return (
    <span className="font-black text-xl tracking-tight">
      <span className="text-blue-600">G</span>
      <span className="text-red-500">o</span>
      <span className="text-yellow-500">o</span>
      <span className="text-blue-600">g</span>
      <span className="text-green-600">l</span>
      <span className="text-red-500">e</span>
    </span>
  );
}

export default function StockCards({ metrics, onCardClick, highlightedStock, darkMode }) {
  if (!metrics) return null;
  const { symbols, stockMetrics } = metrics;

  const bg          = darkMode ? 'bg-slate-800' : 'bg-white';
  const nameC       = darkMode ? 'text-slate-200' : 'text-slate-800';
  const labelC      = darkMode ? 'text-slate-500' : 'text-slate-400';
  const valueC      = darkMode ? 'text-slate-300' : 'text-slate-700';
  const divider     = darkMode ? 'border-slate-700' : 'border-slate-100';
  const ringActive  = 'ring-2 ring-blue-500 ring-offset-2';

  return (
    <div className="flex gap-4 flex-1">
      {symbols.map((sym, idx) => {
        const m = stockMetrics[sym];
        if (!m) return null;
        const isActive = !highlightedStock || highlightedStock === sym;
        const actionColor = m.actionSize === 'partial' ? 'bg-emerald-500' : 'bg-emerald-600';
        const borderColor = idx === 0 ? 'border-l-blue-600' : 'border-l-blue-400';

        return (
          <div
            key={sym}
            onClick={() => onCardClick?.(sym)}
            className={`rounded-xl shadow-sm border-l-4 ${borderColor} flex-1 p-4 cursor-pointer transition-all duration-200 hover:shadow-md ${bg}
              ${darkMode ? 'border border-slate-700' : 'border border-slate-100'}
              ${!isActive ? 'opacity-40' : ''}
              ${highlightedStock === sym ? ringActive : ''}
            `}
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                {sym === 'AAPL' && <AppleLogo darkMode={darkMode} />}
                {sym === 'GOOG' && <GoogleLogo />}
                {sym !== 'AAPL' && sym !== 'GOOG' && (
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-sm font-bold
                    ${darkMode ? 'bg-slate-700 text-slate-300' : 'bg-slate-100 text-slate-700'}`}>
                    {sym[0]}
                  </div>
                )}
              </div>
              <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded text-white ${actionColor}`}>
                {m.actionSize === 'partial' ? 'Partial Buy' : m.action}
              </span>
            </div>

            {/* Name */}
            <div className={`font-bold text-sm mb-3 ${nameC}`}>
              {STOCK_LOGOS[sym]?.label || sym}
            </div>

            {/* Metrics */}
            <div className="space-y-2">
              {[
                { key: 'WEIGHT',     val: <span className="text-sm font-bold text-blue-500">{(m.weight * 100).toFixed(2)}%</span> },
                { key: 'ALLOCATION', val: <span className={`text-sm font-semibold ${valueC}`}>${m.dollarAllocation.toFixed(2)}</span> },
              ].map(({ key, val }) => (
                <div key={key} className="flex justify-between items-center">
                  <span className={`text-[11px] uppercase font-semibold tracking-wider ${labelC}`}>{key}</span>
                  {val}
                </div>
              ))}

              <div className={`border-t pt-2 flex justify-between items-center ${divider}`}>
                <span className={`text-[11px] uppercase font-semibold tracking-wider ${labelC}`}>LAST CLOSE</span>
                <div className="text-right">
                  <div className={`text-lg font-bold ${nameC}`}>${m.latestClose.toFixed(2)}</div>
                  <div className={`text-[11px] font-semibold flex items-center gap-0.5 justify-end
                    ${m.dailyChange >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                    {m.dailyChange >= 0 ? '↑+' : '↓'}{m.dailyChange.toFixed(2)}%
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
