/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { StationWithReading, FilterSettings, TempUnit } from '../types/nostr';
import { formatTemp, getGeohashPrecisionInfo } from '../lib/nostr';
import * as nip19 from 'nostr-tools/nip19';
import {
  X,
  Copy,
  Check,
  Code2,
  Activity,
  Radio,
  MapPin,
  Cpu,
  Clock,
  Droplets,
  Gauge,
  Tag,
  ExternalLink,
} from 'lucide-react';

interface StationDetailDrawerProps {
  item: StationWithReading | null;
  onClose: () => void;
  filterSettings: FilterSettings;
}

export const StationDetailDrawer: React.FC<StationDetailDrawerProps> = ({
  item,
  onClose,
  filterSettings,
}) => {
  const [activeTab, setActiveTab] = useState<'reading' | 'history' | 'events'>('reading');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!item) return null;

  const { station, latestReading, readingHistory } = item;
  const isTpms = latestReading ? latestReading.isTpms : station.isTpmsStation;

  let npub = '';
  try {
    npub = nip19.npubEncode(station.pubkey);
  } catch {
    npub = station.pubkey;
  }

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const currentTemp = latestReading ? latestReading.tempC : undefined;
  const tempDisplay = currentTemp !== undefined ? formatTemp(currentTemp, filterSettings.tempUnit) : '--';

  const getTempThermalStyle = (tempC?: number) => {
    if (tempC === undefined || tempC === null) {
      return {
        text: 'text-slate-400',
        glow: 'rgba(148, 163, 184, 0.08)',
        border: 'border-[#1e2640]',
        badgeBg: 'bg-slate-900',
        badgeText: 'text-slate-300',
        badgeBorder: 'border-slate-700',
        tierName: 'Standby / No Reading',
      };
    }
    if (tempC < 10) {
      return {
        text: 'text-sky-300',
        glow: 'rgba(56, 189, 248, 0.22)',
        border: 'border-sky-500/50',
        badgeBg: 'bg-sky-950/80',
        badgeText: 'text-sky-300',
        badgeBorder: 'border-sky-500/60',
        tierName: 'Cold (<10°C)',
      };
    }
    if (tempC < 25) {
      return {
        text: 'text-emerald-300',
        glow: 'rgba(16, 185, 129, 0.22)',
        border: 'border-emerald-500/50',
        badgeBg: 'bg-emerald-950/80',
        badgeText: 'text-emerald-300',
        badgeBorder: 'border-emerald-500/60',
        tierName: 'Moderate (10–25°C)',
      };
    }
    if (tempC < 35) {
      return {
        text: 'text-amber-300',
        glow: 'rgba(245, 158, 11, 0.25)',
        border: 'border-amber-500/50',
        badgeBg: 'bg-amber-950/80',
        badgeText: 'text-amber-300',
        badgeBorder: 'border-amber-500/60',
        tierName: 'Warm (25–35°C)',
      };
    }
    if (tempC < 45) {
      return {
        text: 'text-orange-400',
        glow: 'rgba(249, 115, 22, 0.3)',
        border: 'border-orange-500/50',
        badgeBg: 'bg-orange-950/80',
        badgeText: 'text-orange-300',
        badgeBorder: 'border-orange-500/60',
        tierName: 'Hot Asphalt (35–45°C)',
      };
    }
    return {
      text: 'text-rose-400',
      glow: 'rgba(244, 63, 94, 0.35)',
      border: 'border-rose-500/60',
      badgeBg: 'bg-rose-950/80',
      badgeText: 'text-rose-300',
      badgeBorder: 'border-rose-500/60',
      tierName: 'Critical Thermal (>45°C)',
    };
  };

  const thermalStyle = getTempThermalStyle(currentTemp);

  return (
    <div className="fixed inset-y-0 right-0 w-full sm:w-[440px] md:w-[480px] bg-[#090b14] border-l border-[#1c2236] shadow-2xl z-40 flex flex-col overflow-hidden text-slate-100 font-sans">
      {/* Header */}
      <div className="p-4 bg-[#0d101e] border-b border-[#1c2236] flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span
              className={`text-[11px] font-mono font-semibold uppercase tracking-wider px-2 py-0.5 rounded ${
                isTpms
                  ? 'bg-amber-950/80 text-amber-300 border border-amber-800/80 shadow-[0_0_8px_rgba(245,158,11,0.2)]'
                  : 'bg-sky-950/80 text-sky-300 border border-sky-800/80'
              }`}
            >
              {isTpms ? 'TPMSTempNet (Multi-TPMS)' : 'Standard Weather Station'}
            </span>
            <span className="text-[11px] text-slate-400 font-mono">
              Kind 16158
            </span>
          </div>

          <h2 className="text-base font-bold text-slate-100 truncate">
            {station.name}
          </h2>

          <div className="text-xs text-slate-400 mt-1 flex items-center gap-1 truncate font-mono">
            <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-500" />
            <span>
              {station.geohash ? `Geohash: ${station.geohash}` : `${station.lat.toFixed(4)}, ${station.lon.toFixed(4)}`}
            </span>
            <span className="text-slate-600">·</span>
            <span className="text-slate-400 truncate">
              {station.lat.toFixed(3)}°, {station.lon.toFixed(3)}°
            </span>
          </div>
        </div>

        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-[#141829] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Tab bar */}
      <div className="flex border-b border-[#1c2236] bg-[#0b0e1b] px-4 text-xs font-medium">
        <button
          onClick={() => setActiveTab('reading')}
          className={`py-2.5 px-3 border-b-2 transition-all flex items-center gap-1.5 ${
            activeTab === 'reading'
              ? 'border-amber-400 text-amber-400 font-semibold drop-shadow-[0_0_8px_rgba(245,158,11,0.3)]'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          <span>Latest Reading</span>
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`py-2.5 px-3 border-b-2 transition-all flex items-center gap-1.5 ${
            activeTab === 'history'
              ? 'border-amber-400 text-amber-400 font-semibold drop-shadow-[0_0_8px_rgba(245,158,11,0.3)]'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>History Trend</span>
        </button>

        <button
          onClick={() => setActiveTab('events')}
          className={`py-2.5 px-3 border-b-2 transition-all flex items-center gap-1.5 ${
            activeTab === 'events'
              ? 'border-amber-400 text-amber-400 font-semibold drop-shadow-[0_0_8px_rgba(245,158,11,0.3)]'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Code2 className="w-3.5 h-3.5" />
          <span>Nostr Events</span>
        </button>
      </div>

      {/* Main Drawer Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
        {activeTab === 'reading' && (
          <div className="space-y-4">
            {/* Primary Thermal Card with dynamic infrared ambient glow */}
            <div className={`bg-[#0d101e] border ${thermalStyle.border} rounded-xl p-4 relative overflow-hidden shadow-xl`}>
              {/* Thermal backglow */}
              <div
                className="absolute -top-12 -right-12 w-48 h-48 rounded-full pointer-events-none blur-3xl opacity-70"
                style={{ backgroundColor: thermalStyle.glow }}
              />

              <div className="relative z-10">
                <div className="flex items-center justify-between text-slate-400 font-mono text-[11px] uppercase mb-1">
                  <span>{isTpms ? 'Asphalt / Ambient Temperature' : 'Ambient Air Temperature'}</span>
                  {latestReading && (
                    <span className="text-slate-500 font-normal">
                      {Math.max(1, Math.floor(Date.now() / 1000 - latestReading.createdAt))}s ago
                    </span>
                  )}
                </div>

                <div className="flex items-baseline justify-between gap-3 my-2 flex-wrap">
                  <span className={`text-4xl font-mono font-bold tabular-nums tracking-tight ${thermalStyle.text}`}>
                    {tempDisplay}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase tracking-wider font-semibold ${thermalStyle.badgeBg} ${thermalStyle.badgeText} ${thermalStyle.badgeBorder}`}>
                      {thermalStyle.tierName}
                    </span>
                    <span className="text-xs font-mono text-slate-400 bg-[#060810] border border-[#1e2640] px-2 py-0.5 rounded">
                      {latestReading?.sensorSource || station.sensorType}
                    </span>
                  </div>
                </div>

                {/* Tag and Indexing D-Tag */}
                <div className="mt-3 pt-3 border-t border-[#1e2640] space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400 text-[11px]">d-tag:</span>
                    <span className="font-mono text-xs text-amber-300 font-semibold bg-amber-950/40 px-2 py-0.5 rounded border border-amber-800/40 truncate">
                      {latestReading?.dTag || station.dTag}
                    </span>
                  </div>

                  {latestReading?.topics && latestReading.topics.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap pt-1">
                      <Tag className="w-3 h-3 text-slate-500" />
                      {latestReading.topics.map((t) => (
                        <span
                          key={t}
                          className="text-[10px] font-mono text-slate-300 bg-[#060810] border border-[#1e2640] px-1.5 py-0.5 rounded"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Optional atmospheric metrics for weather stations */}
            {latestReading?.weatherMetrics && (latestReading.weatherMetrics.humidity !== undefined || latestReading.weatherMetrics.pressure_hpa !== undefined) && (
              <div className="grid grid-cols-2 gap-2.5 font-mono">
                {latestReading.weatherMetrics.humidity !== undefined && (
                  <div className="bg-[#0d101e] border border-[#1e2640] rounded-lg p-3">
                    <div className="text-[10px] text-slate-400 uppercase flex items-center gap-1 mb-1">
                      <Droplets className="w-3 h-3 text-sky-400" />
                      <span>Humidity</span>
                    </div>
                    <div className="text-lg font-bold text-slate-100 tabular-nums">
                      {latestReading.weatherMetrics.humidity}%
                    </div>
                  </div>
                )}
                {latestReading.weatherMetrics.pressure_hpa !== undefined && (
                  <div className="bg-[#0d101e] border border-[#1e2640] rounded-lg p-3">
                    <div className="text-[10px] text-slate-400 uppercase flex items-center gap-1 mb-1">
                      <Gauge className="w-3 h-3 text-amber-400" />
                      <span>Pressure</span>
                    </div>
                    <div className="text-lg font-bold text-slate-100 tabular-nums">
                      {latestReading.weatherMetrics.pressure_hpa} hPa
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TPMSTempNet Node Specification (Kind 16158) */}
            <div className="bg-[#0d101e] border border-[#1e2640] rounded-xl p-3.5 space-y-2.5">
              <div className="text-xs font-mono font-semibold uppercase text-slate-300 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-amber-400" />
                <span>Station Profile (Kind 16158)</span>
              </div>

              {station.description && (
                <p className="text-slate-300 leading-relaxed text-[11px]">
                  {station.description}
                </p>
              )}

              <div className="space-y-1.5 font-mono text-slate-300 pt-1 border-t border-[#1e2640]">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Sensor:</span>
                  <span className="text-slate-200">{station.sensorType} (status: {station.sensorStatus})</span>
                </div>
                {station.connectivity && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Connectivity:</span>
                    <span className="text-slate-200">{station.connectivity}</span>
                  </div>
                )}
                {station.power && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Power:</span>
                    <span className="text-slate-200">{station.power}</span>
                  </div>
                )}
                {station.geohash && (
                  <div className="space-y-1">
                    <div className="flex justify-between gap-2 items-center">
                      <span className="text-slate-500">Geohash:</span>
                      <div className="flex items-center gap-1.5 font-mono">
                        <span className="text-amber-300 font-semibold">{station.geohash}</span>
                        <span className="text-[10px] text-slate-400 bg-[#060810] px-1.5 py-0.5 rounded border border-[#1e2640]">
                          prec {station.geohash.length} ({getGeohashPrecisionInfo(station.geohash.length).resolution})
                        </span>
                      </div>
                    </div>
                    <div className="text-[10px] text-slate-500 font-sans text-right">
                      Relays accept any precision; 7 is TPMSTempNet default (overridable in weewx.conf)
                    </div>
                  </div>
                )}
                <div className="flex justify-between gap-2 items-center pt-1 border-t border-[#1e2640]">
                  <span className="text-slate-500">Pubkey:</span>
                  <div className="flex items-center gap-1">
                    <span className="text-amber-400 truncate max-w-[150px]">
                      {npub.slice(0, 10)}...{npub.slice(-6)}
                    </span>
                    <button
                      onClick={() => copyToClipboard(npub, 'npub')}
                      className="p-1 hover:bg-[#141829] rounded text-slate-400 hover:text-slate-200"
                      title="Copy npub"
                    >
                      {copiedId === 'npub' ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Historical Temperature Trend */}
        {activeTab === 'history' && (
          <div className="space-y-4">
            <div className="bg-[#0d101e] border border-[#1e2640] rounded-xl p-4 shadow-lg">
              <div className="text-xs font-mono font-semibold uppercase text-slate-200 mb-1 flex items-center justify-between">
                <span>Recent Temperature Trend</span>
                <span className="text-[10px] font-normal text-amber-400 font-mono">Last 24h Window</span>
              </div>
              <p className="text-xs text-slate-400 mb-4 font-sans">
                Consecutive Kind 4223 events received from Nostr relays for this node.
              </p>

              {/* Trend Chart */}
              <div className="h-40 w-full relative">
                <SimpleTrendChart
                  history={readingHistory}
                  tempUnit={filterSettings.tempUnit}
                  isTpms={isTpms}
                />
              </div>
            </div>

            {/* History Table */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono uppercase text-slate-400 font-semibold mb-1">
                Event Sequence
              </div>
              {readingHistory.slice().reverse().map((r) => {
                const rowThermal = getTempThermalStyle(r.tempC);
                return (
                  <div
                    key={r.id}
                    className="bg-[#0d101e] border border-[#1e2640] hover:border-amber-500/40 rounded px-3 py-2 font-mono flex justify-between items-center transition-colors"
                  >
                    <span className="text-slate-400 text-[11px]">
                      {new Date(r.createdAt * 1000).toLocaleTimeString()}
                    </span>
                    <span className="text-slate-500 text-[11px] truncate max-w-[160px]">
                      {r.dTag}
                    </span>
                    <span className={`font-bold tabular-nums text-xs ${rowThermal.text}`}>
                      {formatTemp(r.tempC, filterSettings.tempUnit)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 3: Raw Nostr Events (Kind 16158 and Kind 4223) */}
        {activeTab === 'events' && (
          <div className="space-y-4 font-mono">
            {/* Kind 4223 Reading Event */}
            {latestReading && (
              <div className="bg-[#0d101e] border border-[#1e2640] rounded-xl p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="font-semibold text-amber-300">
                    Reading: Kind 4223
                  </div>
                  <button
                    onClick={() =>
                      copyToClipboard(
                        JSON.stringify(latestReading.rawEvent, null, 2),
                        'raw_4223'
                      )
                    }
                    className="p-1 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded flex items-center gap-1 text-[11px]"
                  >
                    {copiedId === 'raw_4223' ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>Copy JSON</span>
                  </button>
                </div>
                <div className="text-[10px] text-slate-500 truncate">
                  ID: {latestReading.id}
                </div>
                <pre className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[11px] text-slate-300 overflow-x-auto max-h-52 leading-relaxed">
                  {JSON.stringify(latestReading.rawEvent, null, 2)}
                </pre>
              </div>
            )}

            {/* Kind 16158 Profile Event */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <div className="font-semibold text-cyan-300">
                  Profile: Kind 16158
                </div>
                <button
                  onClick={() =>
                    copyToClipboard(
                      JSON.stringify(station.rawEvent, null, 2),
                      'raw_16158'
                    )
                  }
                  className="p-1 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded flex items-center gap-1 text-[11px]"
                >
                  {copiedId === 'raw_16158' ? (
                    <Check className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  <span>Copy JSON</span>
                </button>
              </div>
              <div className="text-[10px] text-slate-500 truncate">
                ID: {station.id}
              </div>
              <pre className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[11px] text-slate-300 overflow-x-auto max-h-52 leading-relaxed">
                {JSON.stringify(station.rawEvent, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </div>

      {/* Drawer persistent footer linking to TPMSTempNet */}
      <div className="p-3 bg-slate-900 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
        <span className="flex items-center gap-1.5">
          <Radio className="w-3.5 h-3.5 text-amber-400" />
          <span>Feed readings: <strong className="text-slate-200">TPMSTempNet</strong></span>
        </span>
        <a
          href="https://github.com/TheButterZone/TPMSTempNet"
          target="_blank"
          rel="noopener noreferrer"
          className="text-amber-400 hover:text-amber-300 font-medium flex items-center gap-1 hover:underline"
        >
          <span>View on GitHub</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
};

// SVG Trend line chart for temperature history
const SimpleTrendChart: React.FC<{
  history: StationWithReading['readingHistory'];
  tempUnit: TempUnit;
  isTpms: boolean;
}> = ({ history, tempUnit, isTpms }) => {
  if (!history || history.length === 0) return null;

  const dataPoints = history.map((h) => ({
    time: h.createdAt,
    val: h.tempC,
  }));

  const minVal = Math.min(...dataPoints.map((d) => d.val)) - 1;
  const maxVal = Math.max(...dataPoints.map((d) => d.val)) + 1;
  const range = maxVal - minVal || 1;

  const width = 380;
  const height = 130;
  const padding = 16;

  const pointsString = dataPoints
    .map((p, idx) => {
      const x = padding + (idx / Math.max(1, dataPoints.length - 1)) * (width - padding * 2);
      const y = height - padding - ((p.val - minVal) / range) * (height - padding * 2);
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <svg className="w-full h-full" viewBox={`0 0 ${width} ${height}`}>
      <line
        x1={padding}
        y1={padding}
        x2={width - padding}
        y2={padding}
        stroke="#1e293b"
        strokeDasharray="4 4"
      />
      <line
        x1={padding}
        y1={height - padding}
        x2={width - padding}
        y2={height - padding}
        stroke="#1e293b"
      />
      <polyline
        fill="none"
        stroke={isTpms ? '#f59e0b' : '#38bdf8'}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pointsString}
      />
      {dataPoints.map((p, idx) => {
        const x = padding + (idx / Math.max(1, dataPoints.length - 1)) * (width - padding * 2);
        const y = height - padding - ((p.val - minVal) / range) * (height - padding * 2);
        return (
          <circle
            key={idx}
            cx={x}
            cy={y}
            r="3.5"
            fill="#090d16"
            stroke={isTpms ? '#f59e0b' : '#38bdf8'}
            strokeWidth="2"
          />
        );
      })}
      <text
        x={padding}
        y={padding - 4}
        fill="#94a3b8"
        fontSize="10"
        fontFamily="monospace"
      >
        Max: {formatTemp(maxVal, tempUnit)}
      </text>
      <text
        x={padding}
        y={height - 2}
        fill="#94a3b8"
        fontSize="10"
        fontFamily="monospace"
      >
        Min: {formatTemp(minVal, tempUnit)}
      </text>
    </svg>
  );
};
