/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { FilterSettings, FilterMode, TempUnit } from '../types/nostr';
import { Search, Gauge, CloudSun, Layers, X } from 'lucide-react';

interface FilterControlsProps {
  settings: FilterSettings;
  onChangeSettings: (updater: (prev: FilterSettings) => FilterSettings) => void;
  tpmsCount: number;
  weatherCount: number;
  totalStations: number;
}

export const FilterControls: React.FC<FilterControlsProps> = ({
  settings,
  onChangeSettings,
  tpmsCount,
  weatherCount,
  totalStations,
}) => {
  const handleModeChange = (mode: FilterMode) => {
    onChangeSettings((prev) => ({ ...prev, mode }));
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    onChangeSettings((prev) => ({ ...prev, searchQuery: val }));
  };

  const clearSearch = () => {
    onChangeSettings((prev) => ({ ...prev, searchQuery: '' }));
  };

  const toggleTempUnit = (unit: TempUnit) => {
    onChangeSettings((prev) => ({ ...prev, tempUnit: unit }));
  };

  return (
    <div className="bg-[#0b0e1b]/95 border-b border-[#1c2236] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs z-20 shadow-md">
      {/* Left zone: Mode Filter Tabs */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="text-slate-400 font-medium mr-1 hidden sm:inline">Stream Filter:</span>

        {/* TPMS Tire Temp Mode (Default) */}
        <button
          onClick={() => handleModeChange('tpms')}
          className={`px-3 py-1.5 rounded-md font-medium transition-all whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
            settings.mode === 'tpms'
              ? 'bg-gradient-to-r from-amber-950/90 to-orange-950/80 text-amber-300 border border-amber-500/70 shadow-[0_0_14px_rgba(245,158,11,0.25)] font-semibold'
              : 'bg-[#101426] text-slate-400 hover:text-amber-200 border border-[#1e2640]'
          }`}
        >
          <Gauge className={`w-3.5 h-3.5 ${settings.mode === 'tpms' ? 'text-amber-400' : 'text-slate-400'}`} />
          <span>TPMS Tire Temps</span>
          <span className="font-mono tabular-nums text-[11px] opacity-90">({tpmsCount})</span>
        </button>

        {/* Regular Weather Mode */}
        <button
          onClick={() => handleModeChange('weather')}
          className={`px-3 py-1.5 rounded-md font-medium transition-all whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
            settings.mode === 'weather'
              ? 'bg-gradient-to-r from-sky-950/90 to-cyan-950/80 text-sky-300 border border-sky-500/70 shadow-[0_0_14px_rgba(56,189,248,0.25)] font-semibold'
              : 'bg-[#101426] text-slate-400 hover:text-sky-200 border border-[#1e2640]'
          }`}
        >
          <CloudSun className={`w-3.5 h-3.5 ${settings.mode === 'weather' ? 'text-sky-400' : 'text-slate-400'}`} />
          <span>Regular Weather</span>
          <span className="font-mono tabular-nums text-[11px] opacity-90">({weatherCount})</span>
        </button>

        {/* All / Combined Mode */}
        <button
          onClick={() => handleModeChange('all')}
          className={`px-3 py-1.5 rounded-md font-medium transition-all whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
            settings.mode === 'all'
              ? 'bg-gradient-to-r from-emerald-950/90 via-teal-950/80 to-amber-950/80 text-emerald-300 border border-emerald-500/70 shadow-[0_0_14px_rgba(16,185,129,0.25)] font-semibold'
              : 'bg-[#101426] text-slate-400 hover:text-emerald-200 border border-[#1e2640]'
          }`}
        >
          <Layers className={`w-3.5 h-3.5 ${settings.mode === 'all' ? 'text-emerald-400' : 'text-slate-400'}`} />
          <span>Comprehensive (All)</span>
          <span className="font-mono tabular-nums text-[11px] opacity-90">({totalStations})</span>
        </button>
      </div>

      {/* Middle zone: Search Input */}
      <div className="relative flex-1 min-w-[200px] max-w-xs">
        <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
        <input
          type="text"
          value={settings.searchQuery}
          onChange={handleSearchChange}
          placeholder="Filter nodes, geohash, d-tag..."
          className="w-full bg-[#060810] border border-[#1e2640] rounded-md pl-8 pr-7 py-1 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500/80 focus:ring-1 focus:ring-amber-500/30 text-xs font-mono"
        />
        {settings.searchQuery && (
          <button
            onClick={clearSearch}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>

      {/* Right zone: Unit toggles & Simulation controller */}
      <div className="flex items-center gap-3">
        {/* Temperature unit: 3-way segmented switch */}
        <div className="flex items-center bg-[#060810] border border-[#1e2640] rounded p-0.5">
          <button
            onClick={() => toggleTempUnit('C')}
            className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold transition-all ${
              settings.tempUnit === 'C'
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow-[0_0_8px_rgba(245,158,11,0.4)]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            °C
          </button>
          <button
            onClick={() => toggleTempUnit('F')}
            className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold transition-all ${
              settings.tempUnit === 'F'
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow-[0_0_8px_rgba(245,158,11,0.4)]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            °F
          </button>
          <button
            onClick={() => toggleTempUnit('both')}
            className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold transition-all ${
              settings.tempUnit === 'both'
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow-[0_0_8px_rgba(245,158,11,0.4)]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Both
          </button>
        </div>

        {/* Live status & 24h scope readout (clearly non-interactive) */}
        <div className="flex items-center gap-2 pl-2.5 border-l border-[#1e2640] text-[11px] text-slate-400 font-mono select-none cursor-default">
          <div className="flex items-center gap-1.5" title="Live WebSocket connection receiving Nostr events">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 shadow-[0_0_8px_#10b981]"></span>
            </span>
            <span className="text-slate-300 font-medium hidden sm:inline">Live Push Active</span>
          </div>

          <span className="text-slate-700 hidden sm:inline">·</span>

          <span
            className="text-amber-400/80 tracking-tight whitespace-nowrap"
            title="Telemetry data is strictly filtered to readings published within the last 24 hours. Older archived data is excluded."
          >
            Last 24h Only
          </span>
        </div>
      </div>
    </div>
  );
};
