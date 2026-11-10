/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { StationWithReading, FilterSettings } from '../types/nostr';
import { formatTemp } from '../lib/nostr';
import { X, Search, Gauge, CloudSun, MapPin, ArrowUpRight, Radio, ExternalLink } from 'lucide-react';

interface StationDirectoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  stations: StationWithReading[];
  filterSettings: FilterSettings;
  onSelectStation: (stationId: string) => void;
}

export const StationDirectoryModal: React.FC<StationDirectoryModalProps> = ({
  isOpen,
  onClose,
  stations,
  filterSettings,
  onSelectStation,
}) => {
  const [localSearch, setLocalSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'tpms' | 'weather'>('all');

  if (!isOpen) return null;

  const filtered = stations.filter((item) => {
    const { station, latestReading } = item;
    const isTpms = latestReading ? latestReading.isTpms : station.isTpmsStation;

    if (typeFilter === 'tpms' && !isTpms) return false;
    if (typeFilter === 'weather' && isTpms) return false;

    if (!localSearch) return true;
    const q = localSearch.toLowerCase();
    return (
      station.name.toLowerCase().includes(q) ||
      (station.description && station.description.toLowerCase().includes(q)) ||
      (station.geohash && station.geohash.toLowerCase().includes(q)) ||
      station.dTag.toLowerCase().includes(q) ||
      (latestReading?.dTag && latestReading.dTag.toLowerCase().includes(q))
    );
  });

  const getTempColor = (tempC?: number) => {
    if (tempC === undefined || tempC === null) return 'text-slate-400';
    if (tempC < 10) return 'text-sky-400';
    if (tempC < 25) return 'text-emerald-400';
    if (tempC < 35) return 'text-amber-400';
    if (tempC < 45) return 'text-orange-400';
    return 'text-rose-400';
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#090b14] border border-[#1c2236] rounded-xl w-full max-w-4xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Top Hairline Thermal Spectrum */}
        <div className="h-[2px] w-full thermal-hairline shrink-0" />

        {/* Header */}
        <div className="p-4 bg-[#0d101e] border-b border-[#1c2236] flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <span className="bg-gradient-to-r from-slate-100 to-amber-200 bg-clip-text text-transparent">
                Nostr Station & Sensor Directory
              </span>
              <span className="text-xs font-mono font-normal text-amber-400/90">
                ({filtered.length} active stations within 24 hours)
              </span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Kind 16158 telemetry stations and latest Kind 4223 sensor events.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded text-slate-400 hover:text-slate-200 hover:bg-[#161b2e] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Prominent TPMSTempNet Callout */}
        <div className="px-4 py-2.5 bg-gradient-to-r from-amber-950/70 to-orange-950/50 border-b border-amber-900/50 flex items-center justify-between text-xs text-amber-200 flex-wrap gap-2 shadow-inner">
          <div className="flex items-center gap-2 font-medium">
            <Radio className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Feed live tire temperatures with an RTL-SDR dongle:</span>
          </div>
          <a
            href="https://github.com/TheButterZone/TPMSTempNet"
            target="_blank"
            rel="noopener noreferrer"
            className="text-amber-300 hover:text-amber-100 font-bold inline-flex items-center gap-1 hover:underline text-xs"
          >
            <span>TheButterZone/TPMSTempNet on GitHub</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Filter Toolbar */}
        <div className="p-3 bg-[#0b0e1b] border-b border-[#1c2236] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setTypeFilter('all')}
              className={`px-3 py-1 rounded text-xs font-medium transition-all ${
                typeFilter === 'all'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-bold shadow-[0_0_10px_rgba(16,185,129,0.3)]'
                  : 'bg-[#101426] text-slate-400 hover:text-slate-200 border border-[#1e2640]'
              }`}
            >
              All Types
            </button>
            <button
              onClick={() => setTypeFilter('tpms')}
              className={`px-3 py-1 rounded text-xs font-medium transition-all ${
                typeFilter === 'tpms'
                  ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-bold shadow-[0_0_10px_rgba(245,158,11,0.3)]'
                  : 'bg-[#101426] text-slate-400 hover:text-slate-200 border border-[#1e2640]'
              }`}
            >
              TPMS Telemetry
            </button>
            <button
              onClick={() => setTypeFilter('weather')}
              className={`px-3 py-1 rounded text-xs font-medium transition-all ${
                typeFilter === 'weather'
                  ? 'bg-gradient-to-r from-sky-500 to-cyan-500 text-slate-950 font-bold shadow-[0_0_10px_rgba(56,189,248,0.3)]'
                  : 'bg-[#101426] text-slate-400 hover:text-slate-200 border border-[#1e2640]'
              }`}
            >
              Weather Stations
            </button>
          </div>

          <div className="relative w-64">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search station or callsign..."
              className="w-full bg-[#060810] border border-[#1e2640] rounded pl-8 pr-3 py-1 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500/80 focus:ring-1 focus:ring-amber-500/30 text-xs font-mono"
            />
          </div>
        </div>

        {/* Directory Table */}
        <div className="flex-1 overflow-y-auto">
          <table className="w-full text-left text-xs font-sans">
            <thead className="bg-[#0b0e1b] text-slate-400 uppercase font-mono text-[10px] tracking-wider sticky top-0 border-b border-[#1c2236] z-10">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Station / Sensor</th>
                <th className="py-2.5 px-3 font-semibold">Classification</th>
                <th className="py-2.5 px-3 font-semibold">Coordinates</th>
                <th className="py-2.5 px-3 font-semibold">d-tag</th>
                <th className="py-2.5 px-3 text-right font-semibold">Latest Temp</th>
                <th className="py-2.5 px-4 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#13182b] font-mono text-slate-300">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 font-sans">
                    <Radio className="w-8 h-8 text-amber-500/50 mx-auto mb-2 animate-pulse" />
                    <p className="font-semibold text-slate-200 text-sm">No active stations within 24 hours</p>
                    <p className="text-xs text-slate-400 max-w-md mx-auto mt-1">
                      Waiting for Nostr Kind 4223 telemetry events on the connected relays. Anyone with an RTL-SDR dongle can broadcast live tire readings to the network.
                    </p>
                    <a
                      href="https://github.com/TheButterZone/TPMSTempNet"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-1 text-xs text-amber-400 hover:text-amber-300 font-bold hover:underline"
                    >
                      <span>Deploy node with TPMSTempNet</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const { station, latestReading } = item;
                  const isTpms = latestReading ? latestReading.isTpms : station.isTpmsStation;

                  const primaryTemp = latestReading ? formatTemp(latestReading.tempC, filterSettings.tempUnit) : '--';
                  const tempColor = getTempColor(latestReading?.tempC);

                  return (
                    <tr
                      key={station.id}
                      className="hover:bg-[#101426] transition-colors"
                    >
                      <td className="py-3 px-4 font-sans">
                        <div className="font-semibold text-slate-100">{station.name}</div>
                        <div className="text-[11px] font-mono text-slate-400">
                          Sensor: {station.sensorType}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded font-mono uppercase font-semibold ${
                            isTpms
                              ? 'bg-amber-950/80 text-amber-300 border border-amber-800/80 shadow-[0_0_8px_rgba(245,158,11,0.2)]'
                              : 'bg-sky-950/80 text-sky-300 border border-sky-800/80'
                          }`}
                        >
                          {isTpms ? 'TPMSTempNet' : 'Weather'}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-400 truncate max-w-[180px]">
                        {station.geohash ? `g: ${station.geohash}` : `${station.lat.toFixed(2)}, ${station.lon.toFixed(2)}`}
                      </td>
                      <td className="py-3 px-3 text-[11px] text-slate-400 truncate max-w-[150px]">
                        <span className={isTpms ? 'text-amber-300 font-mono font-medium' : 'text-sky-300 font-mono font-medium'}>
                          {latestReading?.dTag || station.dTag}
                        </span>
                      </td>
                      <td className={`py-3 px-3 text-right font-bold tabular-nums text-sm font-mono ${tempColor}`}>
                        {primaryTemp}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => {
                            onSelectStation(station.id);
                            onClose();
                          }}
                          className="px-2.5 py-1 rounded bg-[#161b2e] hover:bg-amber-500 hover:text-slate-950 text-slate-200 border border-[#242c48] transition-all inline-flex items-center gap-1 text-[11px] font-medium"
                        >
                          <span>Inspect</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
