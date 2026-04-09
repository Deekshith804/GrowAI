import React, { useState, useMemo } from 'react';
import { buildTableRows } from '../utils/calculations';

const COLUMNS = [
  { key: 'date', label: 'DATE', sortable: true },
  { key: 'symbol', label: 'SYMBOL', sortable: true },
  { key: 'open', label: 'OPEN PRICE', sortable: true },
  { key: 'close', label: 'CLOSE PRICE', sortable: true },
  { key: 'high', label: 'SESSION HIGH', sortable: true },
  { key: 'trend', label: 'TREND SIGNAL', sortable: true },
  { key: 'action', label: 'ACTION', sortable: false },
];

const SYMBOL_COLORS = {
  AAPL: 'bg-blue-500',
  GOOG: 'bg-green-500',
  MSFT: 'bg-purple-500',
  AMZN: 'bg-orange-500',
};

const PAGE_SIZE = 10;

export default function DataTable({ filteredData, metrics }) {
  const [sortKey, setSortKey] = useState('date');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);

  const rawRows = useMemo(() => buildTableRows(filteredData), [filteredData]);

  const sorted = useMemo(() => {
    return [...rawRows].sort((a, b) => {
      let av = a[sortKey];
      let bv = b[sortKey];
      if (typeof av === 'string') av = av.toLowerCase();
      if (typeof bv === 'string') bv = bv.toLowerCase();
      if (av < bv) return sortDir === 'asc' ? -1 : 1;
      if (av > bv) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
  }, [rawRows, sortKey, sortDir]);

  const totalPages = Math.ceil(sorted.length / PAGE_SIZE);
  const paginated = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
    setPage(1);
  };

  const SortIcon = ({ col }) => {
    if (sortKey !== col) return <span className="text-slate-300 ml-0.5">↕</span>;
    return <span className="text-blue-500 ml-0.5">{sortDir === 'asc' ? '↑' : '↓'}</span>;
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5 mt-5">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="text-lg font-bold text-slate-800">Asset History Log</div>
          <div className="text-xs text-slate-400 mt-0.5">Recent session data entries for portfolio symbols.</div>
        </div>
        <button className="flex items-center gap-1.5 text-xs text-slate-500 border border-slate-200 rounded-lg px-3 py-1.5 hover:bg-slate-50 transition-colors">
          <span>≡</span>
          <span>Filter</span>
        </button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100">
              {COLUMNS.map(col => (
                <th
                  key={col.key}
                  onClick={() => col.sortable && handleSort(col.key)}
                  className={`text-left py-3 px-3 text-[11px] font-bold uppercase tracking-widest text-slate-400
                    ${col.sortable ? 'cursor-pointer hover:text-slate-600 select-none' : ''}`}
                >
                  {col.label}
                  {col.sortable && <SortIcon col={col.key} />}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paginated.map((row) => {
              const isGain = row.close > row.open;
              const isBullish = row.trend === 'BULLISH';
              return (
                <tr
                  key={row.id}
                  className="border-b border-slate-50 hover:bg-slate-50 transition-colors table-row-hover group"
                >
                  <td className="py-3.5 px-3 text-sm text-slate-600">{row.date}</td>
                  <td className="py-3.5 px-3">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${SYMBOL_COLORS[row.symbol] || 'bg-slate-400'}`} />
                      <span className="font-medium text-slate-700">{row.symbol}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-3 text-slate-600">${row.open.toFixed(2)}</td>
                  <td className="py-3.5 px-3">
                    <span className={`font-semibold ${isGain ? 'text-emerald-600' : 'text-red-500'}`}>
                      ${row.close.toFixed(2)}
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-slate-600">${row.high.toFixed(2)}</td>
                  <td className="py-3.5 px-3">
                    <span className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wide
                      ${isBullish
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-700'
                      }`}>
                      {row.trend}
                    </span>
                  </td>
                  <td className="py-3.5 px-3">
                    <button className="text-slate-400 hover:text-slate-600 text-lg transition-colors group-hover:text-slate-600">
                      •••
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-100">
        <div className="text-xs text-slate-400">
          Showing {Math.min((page - 1) * PAGE_SIZE + 1, sorted.length)} – {Math.min(page * PAGE_SIZE, sorted.length)} of {sorted.length} records
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 uppercase font-semibold tracking-wider">PREVIOUS</span>
          {[...Array(Math.min(totalPages, 3))].map((_, i) => (
            <button
              key={i}
              onClick={() => setPage(i + 1)}
              className={`w-6 h-6 rounded text-xs font-semibold transition-colors
                ${page === i + 1
                  ? 'bg-blue-700 text-white'
                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                }`}
            >
              {i + 1}
            </button>
          ))}
          <button
            onClick={() => setPage(p => Math.min(p + 1, totalPages))}
            className="text-xs text-slate-400 uppercase font-semibold tracking-wider hover:text-slate-600"
          >
            NEXT
          </button>
        </div>
      </div>
    </div>
  );
}
