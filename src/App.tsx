/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  StationWithReading,
  StationMetadata,
  ReadingData,
  FilterSettings,
  RelayInfo,
  NostrEvent,
} from './types/nostr';
import {
  NostrRelayPool,
  DEFAULT_RELAYS,
  parseKind16158,
  parseKind4223,
  formatTemp,
} from './lib/nostr';
import { Header } from './components/Header';
import { FilterControls } from './components/FilterControls';
import { TelemetryMap } from './components/TelemetryMap';
import { StationDetailDrawer } from './components/StationDetailDrawer';
import { StationDirectoryModal } from './components/StationDirectoryModal';
import { RelayManagerDrawer } from './components/RelayManagerDrawer';
import { NsiteGuideModal } from './components/NsiteGuideModal';
import { NewStationBanner } from './components/NewStationBanner';
import { Gauge, CloudSun, Radio, Clock, ExternalLink } from 'lucide-react';

export default function App() {
  // Station & Reading state (starts empty; populated strictly by live Nostr events)
  const [stations, setStations] = useState<StationWithReading[]>([]);
  const [selectedStationId, setSelectedStationId] = useState<string | null>(null);

  // Live telemetry pulse animation tracking (stationId -> timestamp)
  const [pulsingStationIds, setPulsingStationIds] = useState<Record<string, number>>({});

  // Newly discovered station notification banner
  const [newStationBannerData, setNewStationBannerData] = useState<{
    station: StationMetadata;
    reading?: ReadingData;
    timestamp: number;
  } | null>(null);

  // Map fly-to coordinate target
  const [flyToTarget, setFlyToTarget] = useState<{
    lat: number;
    lon: number;
    zoom?: number;
    timestamp: number;
  } | null>(null);

  // Latest event received tracking
  const [latestEventReceived, setLatestEventReceived] = useState<{
    kind: number;
    timestamp: number;
    detail?: string;
  } | null>(null);

  // Ticker for real-time elapsed seconds
  const [nowSec, setNowSec] = useState(() => Math.floor(Date.now() / 1000));
  useEffect(() => {
    const timer = setInterval(() => {
      setNowSec(Math.floor(Date.now() / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const MAX_EVENT_AGE_SEC = 24 * 60 * 60; // 24 hours

  const latestEventFormatted = useMemo(() => {
    if (!latestEventReceived) return 'Listening to relays...';
    const elapsed = Math.max(0, nowSec - latestEventReceived.timestamp);
    // Ignore events older than 24 hours
    if (elapsed > MAX_EVENT_AGE_SEC) return 'Listening to relays...';

    let timeAgo = '';
    if (elapsed < 3) {
      timeAgo = 'just now';
    } else if (elapsed < 60) {
      timeAgo = `${elapsed}s ago`;
    } else if (elapsed < 3600) {
      timeAgo = `${Math.floor(elapsed / 60)}m ago`;
    } else {
      timeAgo = `${Math.floor(elapsed / 3600)}h ago`;
    }
    return `${timeAgo} (k${latestEventReceived.kind})`;
  }, [latestEventReceived, nowSec]);

  // Filter settings - Default to 'tpms' as requested!
  const [filterSettings, setFilterSettings] = useState<FilterSettings>({
    mode: 'tpms',
    searchQuery: '',
    tempUnit: 'C',
    selectedStationId: null,
  });

  // Relays
  const [relays, setRelays] = useState<RelayInfo[]>([]);

  // Modals
  const [isDirectoryModalOpen, setIsDirectoryModalOpen] = useState(false);
  const [isRelaysDrawerOpen, setIsRelaysDrawerOpen] = useState(false);
  const [isNsiteGuideOpen, setIsNsiteGuideOpen] = useState(false);
  const [activeNavTab, setActiveNavTab] = useState<'map' | 'directory'>('map');

  // Grace period to mute pulses while initial historical telemetry backfill streams in
  const isInitialLoadCompleteRef = useRef<boolean>(false);
  const pulsedReadingIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    // Mute pulses during initial historical backlog settling
    const timer = setTimeout(() => {
      isInitialLoadCompleteRef.current = true;
    }, 3500);
    return () => clearTimeout(timer);
  }, []);

  // Trigger radar ping ripple on station marker
  const triggerStationPulse = (stationId: string) => {
    setPulsingStationIds((prev) => ({
      ...prev,
      [stationId]: Date.now(),
    }));
  };

  // Relay Pool instance
  const relayPoolRef = useRef<NostrRelayPool | null>(null);

  // Initialize Relay Pool (continuous push WebSocket stream)
  useEffect(() => {
    const pool = new NostrRelayPool(
      DEFAULT_RELAYS,
      (event: NostrEvent, relayUrl: string) => {
        handleIncomingNostrEvent(event, relayUrl);
      },
      (newStatuses: RelayInfo[]) => {
        setRelays([...newStatuses]);
      }
    );

    relayPoolRef.current = pool;
    setRelays(pool.getStatuses());

    return () => {
      pool.destroy();
    };
  }, []);

  // Handle incoming real Nostr events from relays
  const handleIncomingNostrEvent = (event: NostrEvent, _relayUrl: string) => {
    const eventTime = event.created_at || Math.floor(Date.now() / 1000);
    const now = Math.floor(Date.now() / 1000);
    const ageSec = now - eventTime;

    // Only track as "Latest Event Received" if within 24 hours of now
    if (ageSec >= 0 && ageSec <= MAX_EVENT_AGE_SEC) {
      setLatestEventReceived((prev) => {
        if (!prev || eventTime >= prev.timestamp) {
          return {
            kind: event.kind,
            timestamp: eventTime,
            detail: `Kind ${event.kind}`,
          };
        }
        return prev;
      });
    }

    if (event.kind === 16158) {
      const parsedStation = parseKind16158(event);
      if (!parsedStation) return;

      // Station definitions (Kind 16158) update silently without triggering radar pulses
      setStations((prev) => {
        const existingIdx = prev.findIndex(
          (s) => s.station.dTag === parsedStation.dTag || s.station.id === parsedStation.id
        );
        if (existingIdx >= 0) {
          const updated = [...prev];
          updated[existingIdx] = {
            ...updated[existingIdx],
            station: parsedStation,
          };
          return updated;
        } else {
          return [
            ...prev,
            {
              station: parsedStation,
              latestReading: undefined,
              readingHistory: [],
            },
          ];
        }
      });
    } else if (event.kind === 4223) {
      const parsedReading = parseKind4223(event);
      if (!parsedReading) return;

      const readingAge = now - parsedReading.createdAt;
      // Strictly ignore sensor readings older than 24 hours or anomalous future timestamps
      if (readingAge > MAX_EVENT_AGE_SEC || readingAge < -300) {
        return;
      }

      setStations((prev) => {
        // Try matching by stationRef pubkey, pubkey, or geohash
        let targetIdx = -1;
        if (parsedReading.stationRef) {
          const targetPubkey = parsedReading.stationRef.split(':')[1];
          if (targetPubkey) {
            targetIdx = prev.findIndex((s) => s.station.pubkey === targetPubkey);
          }
        }
        if (targetIdx === -1) {
          targetIdx = prev.findIndex((s) => s.station.pubkey === parsedReading.pubkey);
        }
        if (targetIdx === -1 && parsedReading.geohash) {
          targetIdx = prev.findIndex((s) => s.station.geohash === parsedReading.geohash);
        }

        if (targetIdx >= 0) {
          const updated = [...prev];
          const curr = updated[targetIdx];

          // Deduplicate by event id and keep only readings from within the last 24 hours
          const filteredHistory = curr.readingHistory.filter(
            (r) => r.id !== parsedReading.id && now - r.createdAt <= MAX_EVENT_AGE_SEC
          );

          // Sort history strictly ascending by createdAt (oldest to newest)
          const updatedHistory = [...filteredHistory, parsedReading]
            .sort((a, b) => a.createdAt - b.createdAt)
            .slice(-24);

          // The true latest reading is strictly the one with the newest createdAt timestamp
          const trueLatest = updatedHistory[updatedHistory.length - 1];

          // Check if this incoming reading was created strictly AFTER the previous latest reading
          const prevLatestCreatedAt = curr.latestReading ? curr.latestReading.createdAt : 0;
          const isStrictlyNewerReading =
            curr.latestReading !== undefined &&
            parsedReading.createdAt > prevLatestCreatedAt;

          updated[targetIdx] = {
            ...curr,
            latestReading: trueLatest,
            readingHistory: updatedHistory,
          };

          // Only pulse radar if:
          // 1. Initial historical load has settled (not on initial boot or reconnect replay)
          // 2. The reading was created strictly after the last one received
          // 3. This event ID hasn't already been pulsed (deduplicates multi-relay delivery)
          if (
            isInitialLoadCompleteRef.current &&
            isStrictlyNewerReading &&
            !pulsedReadingIdsRef.current.has(parsedReading.id)
          ) {
            pulsedReadingIdsRef.current.add(parsedReading.id);
            if (pulsedReadingIdsRef.current.size > 2000) {
              const firstVal = pulsedReadingIdsRef.current.values().next().value;
              if (firstVal) pulsedReadingIdsRef.current.delete(firstVal);
            }
            triggerStationPulse(curr.station.id);
          }

          return updated;
        }

        // Auto-register station if coordinates/geohash present and reading is within 24 hours
        if (parsedReading.lat !== undefined && parsedReading.lon !== undefined) {
          const autoStation: StationMetadata = {
            id: `station-${parsedReading.pubkey.slice(0, 8)}-${parsedReading.geohash || Date.now()}`,
            pubkey: parsedReading.pubkey,
            dTag: parsedReading.geohash ? `station-${parsedReading.geohash}` : `station-${parsedReading.pubkey.slice(0, 8)}`,
            name: parsedReading.isTpms
              ? `TPMSTempNet [${parsedReading.geohash || parsedReading.dTag}]`
              : `Weather Station [${parsedReading.geohash || parsedReading.dTag}]`,
            description: `Live Kind 4223 telemetry node (${parsedReading.sensorSource})`,
            geohash: parsedReading.geohash,
            lat: parsedReading.lat,
            lon: parsedReading.lon,
            power: 'Mains / Solar',
            connectivity: 'Nostr WebSocket Stream',
            sensorType: parsedReading.sensorSource || (parsedReading.isTpms ? 'Multi-TPMS SDR' : 'Ambient Sensor'),
            sensorStatus: 'Active Broadcast',
            isTpmsStation: parsedReading.isTpms,
            relays: [_relayUrl],
            createdAt: parsedReading.createdAt,
            rawEvent: event,
          };

          // Only pulse and show banner if this new station arrives AFTER initial load complete
          if (isInitialLoadCompleteRef.current && !pulsedReadingIdsRef.current.has(parsedReading.id)) {
            pulsedReadingIdsRef.current.add(parsedReading.id);
            triggerStationPulse(autoStation.id);

            setNewStationBannerData({
              station: autoStation,
              reading: parsedReading,
              timestamp: Date.now(),
            });
          }

          return [
            ...prev,
            {
              station: autoStation,
              latestReading: parsedReading,
              readingHistory: [parsedReading],
            },
          ];
        }

        return prev;
      });
    }
  };

  // Active stations strictly verified with telemetry within the last 24 hours
  const activeStations = useMemo(() => {
    return stations.filter(
      (s) => s.latestReading && nowSec - s.latestReading.createdAt <= MAX_EVENT_AGE_SEC
    );
  }, [stations, nowSec, MAX_EVENT_AGE_SEC]);

  // Filtered active stations based on mode & search for map view
  const filteredStations = useMemo(() => {
    return activeStations.filter((item) => {
      const { station, latestReading } = item;
      const isTpms = latestReading ? latestReading.isTpms : station.isTpmsStation;

      // Stream filter mode
      if (filterSettings.mode === 'tpms' && !isTpms) return false;
      if (filterSettings.mode === 'weather' && isTpms) return false;

      // Search query
      if (filterSettings.searchQuery) {
        const q = filterSettings.searchQuery.toLowerCase();
        const matchesName = station.name.toLowerCase().includes(q);
        const matchesGeohash = station.geohash && station.geohash.toLowerCase().includes(q);
        const matchesSensor = station.sensorType && station.sensorType.toLowerCase().includes(q);
        const matchesDTag =
          station.dTag.toLowerCase().includes(q) ||
          (latestReading && latestReading.dTag.toLowerCase().includes(q));

        if (!matchesName && !matchesGeohash && !matchesSensor && !matchesDTag) {
          return false;
        }
      }

      return true;
    });
  }, [activeStations, filterSettings.mode, filterSettings.searchQuery]);

  // Counts for tabs strictly reflecting active stations with <24h telemetry
  const tpmsCount = useMemo(() => {
    return activeStations.filter((s) => s.latestReading ? s.latestReading.isTpms : s.station.isTpmsStation).length;
  }, [activeStations]);

  const weatherCount = useMemo(() => {
    return activeStations.filter((s) => s.latestReading ? !s.latestReading.isTpms : !s.station.isTpmsStation).length;
  }, [activeStations]);

  // Selected station object
  const selectedStationItem = useMemo(() => {
    if (!selectedStationId) return null;
    return activeStations.find((s) => s.station.id === selectedStationId) || stations.find((s) => s.station.id === selectedStationId) || null;
  }, [activeStations, stations, selectedStationId]);


  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[#07090e] text-slate-100 font-sans select-none">
      {/* Zone 1, 2, 3: Top Navigation Bar */}
      <Header
        onOpenRelays={() => setIsRelaysDrawerOpen(true)}
        onOpenDirectory={() => setIsDirectoryModalOpen(true)}
        onOpenNsiteGuide={() => setIsNsiteGuideOpen(true)}
        relays={relays}
        activeNavTab={activeNavTab}
        setActiveNavTab={setActiveNavTab}
      />

      {/* Stream Filter Controls & Metrics Bar */}
      <FilterControls
        settings={filterSettings}
        onChangeSettings={setFilterSettings}
        tpmsCount={tpmsCount}
        weatherCount={weatherCount}
        totalStations={activeStations.length}
      />

      {/* Newly Discovered Station Floating Banner (preserves map viewport) */}
      {newStationBannerData && (
        <NewStationBanner
          station={newStationBannerData.station}
          reading={newStationBannerData.reading}
          tempUnit={filterSettings.tempUnit}
          onFlyTo={(lat, lon, stationId) => {
            setFlyToTarget({ lat, lon, zoom: 12, timestamp: Date.now() });
            setSelectedStationId(stationId);
            setNewStationBannerData(null);
          }}
          onDismiss={() => setNewStationBannerData(null)}
        />
      )}

      {/* Main Workspace Stage */}
      <div className="flex-1 relative overflow-hidden flex">
        {/* FOSS World Map View */}
        <div className="flex-1 h-full w-full relative">
          <TelemetryMap
            stations={filteredStations}
            filterSettings={filterSettings}
            selectedStationId={selectedStationId}
            onSelectStation={(id) => setSelectedStationId(id)}
            pulsingStationIds={pulsingStationIds}
            flyToTarget={flyToTarget}
          />

          {/* Quick HUD Ribbon in Top Right */}
          <div className="absolute top-4 right-4 z-20 hidden md:flex items-center gap-3 bg-[#090b14]/90 backdrop-blur border border-[#1c2236] rounded-lg px-3 py-1.5 shadow-xl font-mono text-xs shadow-black/70">
            <div className="flex items-center gap-1.5 text-amber-400">
              <Clock className="w-3.5 h-3.5 text-amber-500" />
              <span>Latest Event: {latestEventFormatted}</span>
            </div>
            <span className="text-[#20273d]">|</span>
            <div className="flex items-center gap-1.5 text-cyan-400">
              <Radio
                className={`w-3.5 h-3.5 ${
                  relays.some((r) => r.status === 'connecting')
                    ? 'animate-pulse text-amber-400'
                    : relays.filter((r) => r.status === 'connected').length === 0
                    ? 'animate-pulse text-rose-400'
                    : 'text-cyan-400'
                }`}
              />
              <span>{relays.filter((r) => r.status === 'connected').length} Relays Connected</span>
            </div>
          </div>
        </div>

        {/* Selected Station Deep-Dive Drawer */}
        {selectedStationItem && (
          <StationDetailDrawer
            item={selectedStationItem}
            onClose={() => setSelectedStationId(null)}
            filterSettings={filterSettings}
          />
        )}
      </div>

      {/* Modals */}
      <StationDirectoryModal
        isOpen={isDirectoryModalOpen}
        onClose={() => setIsDirectoryModalOpen(false)}
        stations={activeStations}
        filterSettings={filterSettings}
        onSelectStation={(id) => {
          setSelectedStationId(id);
          setIsDirectoryModalOpen(false);
        }}
      />

      {relayPoolRef.current && (
        <RelayManagerDrawer
          isOpen={isRelaysDrawerOpen}
          onClose={() => setIsRelaysDrawerOpen(false)}
          relays={relays}
          pool={relayPoolRef.current}
        />
      )}

      <NsiteGuideModal
        isOpen={isNsiteGuideOpen}
        onClose={() => setIsNsiteGuideOpen(false)}
      />
    </div>
  );
}
