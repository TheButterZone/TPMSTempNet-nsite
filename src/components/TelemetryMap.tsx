/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { StationWithReading, FilterSettings } from '../types/nostr';
import { formatTemp, formatTempPin } from '../lib/nostr';
import { Layers, Maximize2, Compass, Radio, ExternalLink } from 'lucide-react';

interface TelemetryMapProps {
  stations: StationWithReading[];
  filterSettings: FilterSettings;
  selectedStationId?: string | null;
  onSelectStation: (stationId: string) => void;
  pulsingStationIds?: Record<string, number>;
  flyToTarget?: { lat: number; lon: number; zoom?: number; timestamp: number } | null;
}

type TileSource = 'osmDark' | 'osm' | 'topo' | 'hot';

export const THERMAL_SCALE_TIERS = [
  {
    colorClass: 'bg-sky-500',
    celsius: '<10°C',
    fahrenheit: '<50°F',
  },
  {
    colorClass: 'bg-emerald-500',
    celsius: '10–25°C',
    fahrenheit: '50–77°F',
  },
  {
    colorClass: 'bg-amber-500',
    celsius: '25–35°C',
    fahrenheit: '77–95°F',
  },
  {
    colorClass: 'bg-orange-500',
    celsius: '35–45°C',
    fahrenheit: '95–113°F',
  },
  {
    colorClass: 'bg-red-600',
    celsius: '>45°C',
    fahrenheit: '>113°F',
  },
];

export const TelemetryMap: React.FC<TelemetryMapProps> = ({
  stations,
  filterSettings,
  selectedStationId,
  onSelectStation,
  pulsingStationIds,
  flyToTarget,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const [currentTile, setCurrentTile] = useState<TileSource>('osmDark');
  const stationsRef = useRef(stations);
  stationsRef.current = stations;

  // Tile layer configurations (100% FOSS, zero API keys required, no carto.com)
  const tileConfigs: Record<
    TileSource,
    { url: string; attribution: string; subdomains?: string | string[]; maxZoom?: number; className?: string }
  > = {
    osmDark: {
      url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
      maxZoom: 19,
      className: 'osm-dark-tiles',
    },
    osm: {
      url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
      maxZoom: 19,
    },
    topo: {
      url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, &copy; <a href="https://opentopomap.org">OpenTopoMap</a>',
      subdomains: ['a', 'b', 'c'],
      maxZoom: 17,
    },
    hot: {
      url: 'https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png',
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, Tiles &copy; <a href="https://www.hotosm.org/">Humanitarian OpenStreetMap Team</a>',
      subdomains: ['a', 'b'],
      maxZoom: 19,
    },
  };

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [42.0, 10.0],
      zoom: 3,
      minZoom: 2,
      maxZoom: 18,
      zoomControl: false,
      attributionControl: true,
    });

    // Add zoom control in top right
    L.control.zoom({ position: 'topright' }).addTo(map);

    // Initial tile layer (OSM with dark FOSS styling)
    const initialConfig = tileConfigs.osmDark;
    const layer = L.tileLayer(initialConfig.url, {
      attribution: initialConfig.attribution,
      subdomains: initialConfig.subdomains || 'abc',
      maxZoom: initialConfig.maxZoom || 19,
      className: initialConfig.className || '',
      tileSize: 256,
      keepBuffer: 8,
      updateWhenIdle: false,
      updateWhenZooming: true,
    }).addTo(map);
    tileLayerRef.current = layer;

    // Markers layer group
    const markers = L.layerGroup().addTo(map);
    markersLayerRef.current = markers;

    mapInstanceRef.current = map;

    // Trigger invalidateSize once layout settles
    const invalidate = () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize({ pan: false });
      }
    };

    const rafId = requestAnimationFrame(invalidate);
    const timer1 = setTimeout(invalidate, 100);
    const timer2 = setTimeout(invalidate, 400);

    // Handle dynamic viewport and container resize automatically
    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && mapContainerRef.current) {
      resizeObserver = new ResizeObserver(() => {
        invalidate();
      });
      resizeObserver.observe(mapContainerRef.current);
    }

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timer1);
      clearTimeout(timer2);
      resizeObserver?.disconnect();
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Handle tile source switch
  const changeTile = (source: TileSource) => {
    if (!mapInstanceRef.current || !tileLayerRef.current) return;
    mapInstanceRef.current.removeLayer(tileLayerRef.current);

    const config = tileConfigs[source];
    const newLayer = L.tileLayer(config.url, {
      attribution: config.attribution,
      subdomains: config.subdomains || 'abc',
      maxZoom: config.maxZoom || 19,
      className: config.className || '',
      tileSize: 256,
      keepBuffer: 8,
      updateWhenIdle: false,
      updateWhenZooming: true,
    }).addTo(mapInstanceRef.current);

    tileLayerRef.current = newLayer;
    setCurrentTile(source);
    mapInstanceRef.current.invalidateSize({ pan: false });
  };

  // Helper to determine primary temperature value and thermal color
  const getThermalData = (item: StationWithReading) => {
    const reading = item.latestReading;
    if (!reading) {
      return {
        tempC: null,
        label: 'Awaiting Telemetry',
        bg: '#1e293b',
        border: '#475569',
        text: '#94a3b8',
        hasReading: false,
      };
    }

    const tempC = reading.tempC;
    const label = reading.isTpms ? 'Asphalt Temp' : 'Ambient Temp';

    // Determine color scale based on temperature
    let bg = '#10b981'; // Moderate green
    let border = '#34d399';
    let text = '#ffffff';

    if (tempC < 10) {
      bg = '#0284c7'; // Cold blue
      border = '#38bdf8';
    } else if (tempC >= 10 && tempC < 25) {
      bg = '#059669'; // Moderate green
      border = '#10b981';
    } else if (tempC >= 25 && tempC < 35) {
      bg = '#d97706'; // Warm amber
      border = '#f59e0b';
    } else if (tempC >= 35 && tempC < 45) {
      bg = '#ea580c'; // Hot orange
      border = '#f97316';
    } else {
      bg = '#dc2626'; // High thermal crimson (>45°C)
      border = '#ef4444';
    }

    return { tempC, label, bg, border, text, hasReading: true };
  };

  // Update Markers on station list change or filter change
  useEffect(() => {
    if (!mapInstanceRef.current || !markersLayerRef.current) return;
    const markersGroup = markersLayerRef.current;
    markersGroup.clearLayers();

    const bounds = L.latLngBounds([]);

    stations.forEach((item) => {
      const { station, latestReading } = item;
      const lat = station.lat;
      const lon = station.lon;

      if (!lat && !lon) return;

      bounds.extend([lat, lon]);

      const isSelected = selectedStationId === station.id;
      const lastPulseTime = pulsingStationIds ? pulsingStationIds[station.id] : undefined;
      const isRadarPulsing = !!(lastPulseTime && Date.now() - lastPulseTime < 2000);
      const thermal = getThermalData(item);
      const isBoth = filterSettings.tempUnit === 'both';
      const tempDisplay = thermal.hasReading && thermal.tempC !== null
        ? formatTempPin(thermal.tempC, filterSettings.tempUnit)
        : '--';
      const popupTempDisplay = thermal.hasReading && thermal.tempC !== null
        ? formatTemp(thermal.tempC, filterSettings.tempUnit)
        : 'Awaiting Telemetry (<24h)';

      const isTpms = latestReading ? latestReading.isTpms : station.isTpmsStation;

      // SVG icon glyph for marker
      const glyphSvg = isTpms
        ? `<svg class="w-3 h-3 inline-block shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v6M12 15v6M3 12h6M15 12h6"/></svg>`
        : `<svg class="w-3 h-3 inline-block shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"/></svg>`;

      // Custom HTML Pin Marker with Leaflet divIcon (static by default)
      const pinHtml = `
        <div class="relative flex flex-col items-center cursor-pointer group">
          <!-- Live Telemetry Radar Ping Animation: single subtle thermal pulse only when a truly newer reading arrives -->
          ${
            isRadarPulsing
              ? `<div class="absolute -inset-2 rounded-full marker-radar-ping pointer-events-none" style="border: 2px solid ${thermal.border}; background-color: ${thermal.border}; opacity: 0.65;"></div>`
              : ''
          }
          
          <!-- Pill Badge Marker (static by default, subtle pop only on live reading) -->
          <div class="relative px-2 py-1 rounded-md text-xs font-mono font-bold tracking-tight shadow-lg transition-transform transform group-hover:scale-110 flex items-center gap-1.5 whitespace-nowrap ${
            isRadarPulsing ? 'marker-pop ring-2 ring-amber-400/80' : ''
          }"
               style="background-color: ${thermal.bg}; border: 1.5px solid ${isSelected ? '#38bdf8' : isRadarPulsing ? '#f59e0b' : thermal.border}; color: ${thermal.text}; box-shadow: 0 4px 12px rgba(0,0,0,0.5);">
            ${glyphSvg}
            <span class="tabular-nums">${tempDisplay}</span>
            ${isSelected ? '<span class="w-1.5 h-1.5 rounded-full bg-cyan-300"></span>' : ''}
          </div>

          <!-- Pointer Triangle -->
          <div class="w-0 h-0 border-x-4 border-x-transparent border-t-6" style="border-top-color: ${thermal.bg}; margin-top: -1px;"></div>
        </div>
      `;

      const customIcon = L.divIcon({
        className: 'custom-nostr-pin',
        html: pinHtml,
        iconSize: [isBoth ? 98 : 60, 32],
        iconAnchor: [isBoth ? 49 : 30, 32],
        popupAnchor: [0, -32],
      });

      const marker = L.marker([lat, lon], { icon: customIcon });

      // Build rich popup content conforming to TPMSTempNet
      const popupHtml = `
        <div class="p-3 text-slate-100 max-w-xs font-sans text-xs">
          <div class="flex items-center justify-between gap-2 mb-1">
            <span class="font-semibold text-sm text-slate-100 truncate">${station.name}</span>
            <span class="px-1.5 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider ${
              isTpms ? 'bg-amber-950 text-amber-300 border border-amber-800' : 'bg-sky-950 text-sky-300 border border-sky-800'
            }">
              ${isTpms ? 'TPMSTempNet' : 'Weather'}
            </span>
          </div>

          <div class="text-[11px] text-slate-400 mb-2 font-mono truncate">
            ${station.geohash ? `Geohash: ${station.geohash}` : `${lat.toFixed(4)}, ${lon.toFixed(4)}`}
          </div>

          <div class="bg-slate-900 border border-slate-800 rounded p-2 mb-2 font-mono tabular-nums">
            <div class="flex justify-between items-center text-slate-300">
              <span class="text-slate-400">${thermal.label}:</span>
              <span class="font-bold text-slate-100 text-sm">${popupTempDisplay}</span>
            </div>
            <div class="text-[11px] text-slate-400 mt-1 pt-1 border-t border-slate-800 flex justify-between">
              <span>Sensor: ${latestReading?.sensorSource || station.sensorType}</span>
              ${latestReading?.weatherMetrics?.humidity !== undefined ? `<span>${latestReading.weatherMetrics.humidity}% RH</span>` : ''}
            </div>
          </div>

          <div class="text-[10px] text-slate-500 font-mono truncate mb-2">
            d-tag: <span class="text-slate-300">${latestReading?.dTag || station.dTag}</span>
          </div>

          <button id="inspect-btn-${station.id}" class="w-full py-1 px-2 text-center rounded bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-semibold transition-colors">
            Inspect Node & Nostr Events
          </button>
        </div>
      `;

      marker.bindPopup(popupHtml, { maxWidth: 300 });

      marker.on('click', () => {
        onSelectStation(station.id);
      });

      marker.on('popupopen', () => {
        const btn = document.getElementById(`inspect-btn-${station.id}`);
        if (btn) {
          btn.onclick = () => {
            onSelectStation(station.id);
          };
        }
      });

      markersGroup.addLayer(marker);
    });
  }, [stations, filterSettings, selectedStationId, pulsingStationIds]);

  // Handle explicit Fly-To requests (e.g. from New Station Banner)
  const lastFlyToTimestampRef = useRef<number>(0);
  useEffect(() => {
    if (!flyToTarget || !mapInstanceRef.current) return;
    if (flyToTarget.timestamp === lastFlyToTimestampRef.current) return;
    lastFlyToTimestampRef.current = flyToTarget.timestamp;

    mapInstanceRef.current.flyTo([flyToTarget.lat, flyToTarget.lon], flyToTarget.zoom ?? 12, {
      duration: 1.5,
    });
  }, [flyToTarget]);

  // Only center on selected station when selection ID genuinely changes
  const lastSelectedIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!selectedStationId || !mapInstanceRef.current) {
      lastSelectedIdRef.current = selectedStationId || null;
      return;
    }
    if (selectedStationId === lastSelectedIdRef.current) return;
    lastSelectedIdRef.current = selectedStationId;

    const selectedItem = stations.find((s) => s.station.id === selectedStationId);
    if (selectedItem && mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([selectedItem.station.lat, selectedItem.station.lon], 9, {
        duration: 1.0,
      });
    }
  }, [selectedStationId, stations]);

  // Fit bounds to all active stations (respects comprehensive mode and active stream filter)
  const handleFitBounds = (animate = true, isInitialAutoFit = false) => {
    if (!mapInstanceRef.current) return;
    const currentStations = stationsRef.current.length > 0 ? stationsRef.current : stations;
    if (currentStations.length === 0) return;
    const map = mapInstanceRef.current;

    let targetStations = currentStations;
    // On first load, focus on active TPMS stations unless user is already in comprehensive mode
    if (isInitialAutoFit && filterSettings.mode !== 'all') {
      const tpmsStations = currentStations.filter((s) =>
        s.latestReading ? s.latestReading.isTpms : s.station.isTpmsStation
      );
      if (tpmsStations.length > 0) {
        targetStations = tpmsStations;
      }
    } else {
      // In Comprehensive ('all') or standard filtering, frame all stations matching the active filter
      targetStations = currentStations;
    }

    const validStations = targetStations.filter(
      (s) => typeof s.station.lat === 'number' && typeof s.station.lon === 'number'
    );
    if (validStations.length === 0) return;

    if (validStations.length === 1) {
      const s = validStations[0];
      if (animate) {
        map.flyTo([s.station.lat, s.station.lon], 11, { duration: 1.2 });
      } else {
        map.setView([s.station.lat, s.station.lon], 11);
      }
      return;
    }

    const bounds = L.latLngBounds(validStations.map((s) => [s.station.lat, s.station.lon]));
    if (bounds.isValid()) {
      if (animate) {
        map.flyToBounds(bounds.pad(0.2), { maxZoom: 11, duration: 1.2 });
      } else {
        map.fitBounds(bounds.pad(0.2), { maxZoom: 11 });
      }
    }
  };

  // Automatically center & frame active TPMS stations on first visit
  const hasInitialAutoFittedRef = useRef<boolean>(false);
  useEffect(() => {
    if (hasInitialAutoFittedRef.current || !mapInstanceRef.current || stations.length === 0) return;

    hasInitialAutoFittedRef.current = true;
    requestAnimationFrame(() => {
      handleFitBounds(true, true);
    });
  }, [stations]);

  // Automatically center/frame stations whenever switching stream filter modes (e.g. Comprehensive, Regular Weather)
  const lastFittedModeRef = useRef<string>(filterSettings.mode);
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    if (lastFittedModeRef.current !== filterSettings.mode) {
      if (stations.length > 0) {
        lastFittedModeRef.current = filterSettings.mode;
        requestAnimationFrame(() => {
          handleFitBounds(true, false);
        });
      }
    }
  }, [filterSettings.mode, stations]);

  return (
    <div className="relative w-full h-full bg-slate-950 overflow-hidden select-none">
      {/* Leaflet Map Canvas */}
      <div ref={mapContainerRef} className="w-full h-full" />

      {/* Map Control HUD Overlay */}
      <div className="absolute top-4 left-4 z-20 flex flex-col gap-2">
        {/* Tile Layer Selector (100% FOSS, zero API keys) */}
        <div className="bg-[#090b14]/90 backdrop-blur border border-[#1c2236] rounded-lg p-1 shadow-2xl flex items-center gap-1">
          <button
            onClick={() => changeTile('osmDark')}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-all whitespace-nowrap ${
              currentTile === 'osmDark' ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-bold shadow-[0_0_8px_rgba(245,158,11,0.3)]' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            OSM Dark
          </button>
          <button
            onClick={() => changeTile('osm')}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-all whitespace-nowrap ${
              currentTile === 'osm' ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-bold shadow-[0_0_8px_rgba(245,158,11,0.3)]' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            OSM Standard
          </button>
          <button
            onClick={() => changeTile('topo')}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-all whitespace-nowrap ${
              currentTile === 'topo' ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-bold shadow-[0_0_8px_rgba(245,158,11,0.3)]' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            OpenTopo
          </button>
          <button
            onClick={() => changeTile('hot')}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-all whitespace-nowrap ${
              currentTile === 'hot' ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-bold shadow-[0_0_8px_rgba(245,158,11,0.3)]' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Humanitarian
          </button>
        </div>

        {/* Fit all active stations button */}
        <button
          onClick={() => handleFitBounds(true)}
          title="Fit all active stations in view"
          className="bg-[#090b14]/90 hover:bg-[#121626] backdrop-blur border border-[#1c2236] hover:border-amber-500/50 rounded-lg p-2 text-slate-300 hover:text-amber-400 shadow-2xl transition-all self-start flex items-center gap-1.5 text-xs font-medium"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span>Fit All</span>
        </button>
      </div>

      {/* Listening Status Overlay when awaiting events from relays */}
      {stations.length === 0 && (
        <div className="absolute inset-x-4 top-20 md:top-24 max-w-md mx-auto z-20 pointer-events-none">
          <div className="bg-[#090b14]/95 backdrop-blur-md border border-[#1c2236] rounded-xl p-4 shadow-2xl text-center pointer-events-auto">
            <div className="w-10 h-10 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 mx-auto flex items-center justify-center mb-2.5">
              <Radio className="w-5 h-5 animate-pulse" />
            </div>
            <h3 className="text-sm font-semibold text-slate-100 mb-1">
              Listening to Nostr Relays
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed mb-3">
              Connected and waiting for Kind 16158 station announcements and Kind 4223 telemetry readings.
            </p>
            <a
              href="https://github.com/TheButterZone/TPMSTempNet"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-bold transition-all text-xs thermal-cta-glow"
            >
              <span>Feed Readings with RTL-SDR</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      )}

      {/* Map Legend */}
      <div className="absolute bottom-6 left-4 z-20 bg-[#090b14]/90 backdrop-blur border border-[#1c2236] rounded-lg p-2.5 shadow-2xl text-xs text-slate-300 font-mono">
        <div className="text-[10px] text-amber-400/90 uppercase tracking-wider mb-2 font-semibold">
          Thermal Scale ({filterSettings.tempUnit === 'both' ? '°C · °F' : filterSettings.tempUnit === 'F' ? '°F' : '°C'})
        </div>
        <div className="flex items-start gap-3">
          {THERMAL_SCALE_TIERS.map((tier, idx) => (
            <div key={idx} className="flex items-start gap-1.5">
              <span className={`w-2.5 h-2.5 rounded-sm ${tier.colorClass} mt-0.5 shrink-0 shadow-sm`}></span>
              {filterSettings.tempUnit === 'both' ? (
                <div className="flex flex-col text-[11px] leading-tight tabular-nums">
                  <span className="text-slate-200 font-medium">{tier.celsius}</span>
                  <span className="text-slate-400">{tier.fahrenheit}</span>
                </div>
              ) : filterSettings.tempUnit === 'F' ? (
                <span className="text-[11px] text-slate-300 tabular-nums">{tier.fahrenheit}</span>
              ) : (
                <span className="text-[11px] text-slate-300 tabular-nums">{tier.celsius}</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
