/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { StationMetadata, ReadingData, TempUnit } from '../types/nostr';
import { formatTemp } from '../lib/nostr';
import { Radio, Navigation, X, Gauge, CloudSun } from 'lucide-react';

interface NewStationBannerProps {
  station: StationMetadata;
  reading?: ReadingData;
  tempUnit: TempUnit;
  onFlyTo: (lat: number, lon: number, stationId: string) => void;
  onDismiss: () => void;
}

export const NewStationBanner: React.FC<NewStationBannerProps> = ({
  station,
  reading,
  tempUnit,
  onFlyTo,
  onDismiss,
}) => {
  const [progress, setProgress] = useState(100);
  const DURATION_MS = 14000;

  useEffect(() => {
    const startTime = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, 100 - (elapsed / DURATION_MS) * 100);
      setProgress(remaining);
      if (remaining <= 0) {
        clearInterval(interval);
        onDismiss();
      }
    }, 100);

    return () => clearInterval(interval);
  }, [station.id, onDismiss]);

  const isTpms = reading ? reading.isTpms : station.isTpmsStation;
  const tempDisplay = reading ? formatTemp(reading.tempC, tempUnit) : null;

  return (
    <div className="absolute top-4 inset-x-4 max-w-md mx-auto z-40 animate-in fade-in slide-in-from-top-3 duration-300">
      <div className="bg-[#0d101e]/95 backdrop-blur-md border border-amber-500/30 rounded-xl shadow-2xl shadow-black/80 overflow-hidden text-slate-100">
        <div className="h-[2px] w-full thermal-hairline" />
        <div className="p-3 sm:p-3.5 flex items-center justify-between gap-3">
          {/* Icon Badge */}
          <div className="relative shrink-0">
            <div className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Radio className="w-5 h-5 animate-pulse" />
            </div>
            <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500"></span>
            </span>
          </div>

          {/* Details */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider font-semibold bg-amber-950/60 text-amber-300 border border-amber-800/60">
                New Station Detected
              </span>
              <span className="text-[10px] text-slate-400 font-mono truncate">
                {isTpms ? 'TPMSTempNet' : 'Weather'}
              </span>
            </div>

            <div className="font-semibold text-xs text-slate-100 truncate">
              {station.name}
            </div>

            <div className="text-[11px] text-slate-400 font-mono flex items-center gap-2 truncate">
              <span>{station.geohash ? `#${station.geohash}` : `${station.lat.toFixed(3)}, ${station.lon.toFixed(3)}`}</span>
              {tempDisplay && (
                <>
                  <span className="text-slate-600">•</span>
                  <span className="text-amber-300 font-semibold">{tempDisplay}</span>
                </>
              )}
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => onFlyTo(station.lat, station.lon, station.id)}
              className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 active:scale-95 text-slate-950 font-bold transition-all text-xs flex items-center gap-1.5 shadow-md shadow-amber-500/20"
              title="Smoothly center map view on this new station"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>Fly to Station</span>
            </button>

            <button
              onClick={onDismiss}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-[#151928] transition-colors"
              title="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Progress bar to show auto-dismiss countdown */}
        <div className="w-full bg-[#151928] h-0.5">
          <div
            className="h-0.5 thermal-hairline transition-all duration-100 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
};
