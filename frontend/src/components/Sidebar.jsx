import React, { useState } from 'react';

const NAV_ITEMS = [
  { id: 'overview',    icon: '⊞',  label: 'Overview'          },
  { id: 'market',      icon: '📈', label: 'Market Analysis'   },
  { id: 'risk',        icon: '⚠',  label: 'Portfolio Risk'    },
  { id: 'rebalancer',  icon: '⚖️', label: 'Rebalancer'        },
  { id: 'decision',    icon: '🎯', label: 'Decision Engine'   },
  { id: 'features',    icon: '⚙️', label: 'Tech Features'    },
  { id: 'history',     icon: '📋', label: 'Asset History', badge: 'LIVE' },
];

export default function Sidebar({ onExport, darkMode, activeNav, onNavChange }) {
  const bg        = darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200';
  const logo      = darkMode ? 'text-slate-100' : 'text-slate-800';
  const sub       = darkMode ? 'text-slate-500' : 'text-slate-400';
  const divC      = darkMode ? 'border-slate-700' : 'border-slate-100';
  const navIn     = darkMode
    ? 'text-slate-400 hover:bg-slate-700/60 hover:text-slate-200'
    : 'text-slate-500 hover:bg-slate-50/80 hover:text-slate-700';
  const helpC     = darkMode ? 'text-slate-500 hover:text-slate-300' : 'text-slate-400 hover:text-slate-600';
  const helpBdr   = darkMode ? 'border-slate-600' : 'border-slate-300';

  return (
    <aside
      className={`fixed left-0 top-0 h-full w-[190px] border-r flex flex-col z-10 shadow-sm ${bg}`}
      style={{ transition: 'background-color 0.25s, border-color 0.25s' }}
    >
      {/* ── Logo ── */}
      <div className={`px-5 py-5 border-b ${divC}`}>
        <div className="flex items-center gap-2.5 mb-0.5">
          <div className="w-8 h-8 bg-blue-700 rounded-md flex items-center justify-center text-white font-bold text-xs select-none">SA</div>
          <div>
            <div className={`font-bold text-sm leading-tight ${logo}`}>Sovereign</div>
            <div className={`font-bold text-sm leading-tight ${logo}`}>Architect</div>
          </div>
        </div>
        <div className={`text-[10px] font-medium tracking-widest uppercase mt-1 pl-[42px] ${sub}`}>
          Intelligence Suite
        </div>
      </div>

      {/* ── Navigation ── */}
      <nav className="flex-1 py-4 px-3 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const isActive = activeNav === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavChange(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-left group
                ${isActive
                  ? 'bg-blue-700 text-white font-semibold shadow-sm'
                  : navIn
                }`}
              style={{ transition: 'background-color 0.18s, color 0.18s' }}
            >
              <span className="text-base flex-shrink-0">{item.icon}</span>
              <span className="flex-1">{item.label}</span>

              {/* LIVE badge */}
              {item.badge && !isActive && (
                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full
                  ${darkMode ? 'bg-blue-900 text-blue-400' : 'bg-blue-100 text-blue-600'}`}>
                  {item.badge}
                </span>
              )}

              {/* Arrow for panel-opening items */}
              {item.id === 'history' && (
                <span
                  className="text-xs flex-shrink-0"
                  style={{
                    transform: isActive ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform 0.22s',
                    opacity: isActive ? 1 : 0.4,
                  }}
                >
                  ›
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Divider */}
      <div className={`mx-4 border-t mb-3 ${divC}`} />

      {/* ── Export ── */}
      <div className="px-3 pb-4">
        <button
          onClick={onExport}
          className="w-full bg-blue-700 hover:bg-blue-800 active:scale-95 text-white text-sm font-semibold py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 shadow-sm"
          style={{ transition: 'background-color 0.18s, transform 0.1s' }}
        >
          <span>⬇</span>
          <span>Export Report</span>
        </button>
      </div>

      {/* ── Help Center ── */}
      <div className="px-4 pb-5">
        <div
          className={`flex items-center gap-2 text-sm cursor-pointer ${helpC}`}
          style={{ transition: 'color 0.18s' }}
        >
          <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center text-xs font-bold ${helpBdr}`}>?</span>
          <span>Help Center</span>
        </div>
      </div>
    </aside>
  );
}
