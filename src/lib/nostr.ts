/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { generateSecretKey, getPublicKey, finalizeEvent } from 'nostr-tools/pure';
import * as nip19 from 'nostr-tools/nip19';
import {
  NostrEvent,
  StationMetadata,
  ReadingData,
  StationWithReading,
  AuthAccount,
  RelayInfo,
} from '../types/nostr';

// Target Relays configuration directly from TheButterZone/TPMSTempNet nostr_publisher.py
export const DEFAULT_RELAYS: string[] = [
  "wss://relay.relaying.earth",
  "wss://nos.lol",
  "wss://relay.primal.net",
  "wss://relay.snort.social",
  "wss://bitcoiner.social",
  "wss://relay.wellorder.net",
  "wss://relay.nostrfy.org",
  "wss://relay.ditto.pub",
  "wss://relay.dreamith.to"
];

// Helper to convert hex string to Uint8Array
export function hexToBytes(hex: string): Uint8Array {
  const cleanHex = hex.trim().toLowerCase();
  const bytes = new Uint8Array(cleanHex.length / 2);
  for (let i = 0; i < cleanHex.length; i += 2) {
    bytes[i / 2] = parseInt(cleanHex.substring(i, i + 2), 16);
  }
  return bytes;
}

/**
 * Geohash precision helper and documentation.
 *
 * NOTE: Nostr relays (such as wss://relay.relaying.earth) accept ANY geohash precision / length.
 * Precision 7 (~153m x 153m grid) is solely the software default in TPMSTempNet (nostr_publisher.py)
 * to provide neighborhood-level localization while guarding exact driveway/home privacy.
 * This can be overridden by station operators in their `weewx.conf` configuration file.
 */
export function getGeohashPrecisionInfo(length: number): { resolution: string; isDefault: boolean; description: string } {
  const table: Record<number, { res: string; desc: string }> = {
    4: { res: '±20 km (~39 km box)', desc: 'Metro / County area' },
    5: { res: '±2.4 km (~4.9 km box)', desc: 'City / Town level' },
    6: { res: '±610 m (~1.2 km box)', desc: 'Neighborhood level' },
    7: { res: '±76 m (~153 m box)', desc: 'Street / block level (TPMSTempNet default, overridable in weewx.conf)' },
    8: { res: '±19 m (~38 m box)', desc: 'Property / parcel level' },
    9: { res: '±2.4 m (~4.8 m box)', desc: 'High-precision coordinate' },
  };

  const entry = table[length] || { res: `precision ${length}`, desc: `Geohash length ${length}` };
  return {
    resolution: entry.res,
    isDefault: length === 7,
    description: entry.desc,
  };
}

// Pure TypeScript Geohash Encoder (default precision 7 in TPMSTempNet; configurable in weewx.conf)
export function encodeGeohash(latitude: number, longitude: number, precision: number = 7): string {
  const base32 = '0123456789bcdefghjkmnpqrstuvwxyz';
  const latInterval = [-90.0, 90.0];
  const lonInterval = [-180.0, 180.0];
  let geohash = '';
  const bits = [16, 8, 4, 2, 1];
  let bit = 0;
  let ch = 0;
  let even = true;

  while (geohash.length < precision) {
    if (even) {
      const mid = (lonInterval[0] + lonInterval[1]) / 2.0;
      if (longitude > mid) {
        ch |= bits[bit];
        lonInterval[0] = mid;
      } else {
        lonInterval[1] = mid;
      }
    } else {
      const mid = (latInterval[0] + latInterval[1]) / 2.0;
      if (latitude > mid) {
        ch |= bits[bit];
        latInterval[0] = mid;
      } else {
        latInterval[1] = mid;
      }
    }
    even = !even;
    if (bit < 4) {
      bit += 1;
    } else {
      geohash += base32[ch];
      bit = 0;
      ch = 0;
    }
  }
  return geohash;
}

// Pure TypeScript Geohash Decoder
export function decodeGeohash(geohash: string): { lat: number; lon: number } {
  const base32 = '0123456789bcdefghjkmnpqrstuvwxyz';
  let isEven = true;
  let latMin = -90.0;
  let latMax = 90.0;
  let lonMin = -180.0;
  let lonMax = 180.0;

  for (let i = 0; i < geohash.length; i++) {
    const c = geohash[i].toLowerCase();
    const cd = base32.indexOf(c);
    if (cd === -1) continue;

    for (let j = 4; j >= 0; j--) {
      const bit = (cd >> j) & 1;
      if (isEven) {
        const mid = (lonMin + lonMax) / 2.0;
        if (bit === 1) lonMin = mid;
        else lonMax = mid;
      } else {
        const mid = (latMin + latMax) / 2.0;
        if (bit === 1) latMin = mid;
        else latMax = mid;
      }
      isEven = !isEven;
    }
  }

  return {
    lat: (latMin + latMax) / 2.0,
    lon: (lonMin + lonMax) / 2.0,
  };
}

// Parse user-supplied raw nsec (or 64-char hex)
export function parseNsecInput(input: string): { secretKey: Uint8Array; npub: string; pubkeyHex: string; rawNsec: string } {
  const trimmed = input.trim();
  let secretKey: Uint8Array;

  if (trimmed.startsWith('nsec1')) {
    const decoded = nip19.decode(trimmed);
    if (decoded.type !== 'nsec') {
      throw new Error('Provided key is not a valid nsec string.');
    }
    secretKey = decoded.data;
  } else if (/^[0-9a-fA-F]{64}$/.test(trimmed)) {
    secretKey = hexToBytes(trimmed);
  } else {
    throw new Error('Please enter a valid nsec1... key or 64-character hex private key.');
  }

  const pubkeyHex = getPublicKey(secretKey);
  const npub = nip19.npubEncode(pubkeyHex);
  const rawNsec = trimmed.startsWith('nsec1') ? trimmed : nip19.nsecEncode(secretKey);

  return { secretKey, npub, pubkeyHex, rawNsec };
}

// Generate temporary / ephemeral keypair
export function generateTemporaryAccount(): AuthAccount {
  const secretKeyBytes = generateSecretKey();
  const pubkeyHex = getPublicKey(secretKeyBytes);
  const npub = nip19.npubEncode(pubkeyHex);
  const nsec = nip19.nsecEncode(secretKeyBytes);

  return {
    type: 'temporary',
    pubkeyHex,
    npub,
    nsec,
    secretKeyBytes,
  };
}

// Parse Kind 16158 (Station Profile / Definition compliant with TPMSTempNet & relaying.earth)
export function parseKind16158(event: NostrEvent): StationMetadata | null {
  if (event.kind !== 16158) return null;

  let dTag = '';
  let name = '';
  let description: string | undefined;
  let geohash: string | undefined;
  let lat = 0;
  let lon = 0;
  let power: string | undefined;
  let connectivity: string | undefined;
  let sensorType = 'Multi-TPMS';
  let sensorStatus = 'ok';
  let isTpmsStation = false;
  const relays: string[] = [];

  for (const tag of event.tags) {
    const [tagName, val, val2, val3] = tag;
    if (tagName === 'd' && val) dTag = val;
    if (tagName === 'name' && val) name = val;
    if (tagName === 'description' && val) description = val;
    if (tagName === 'g' && val) geohash = val;
    if (tagName === 'power' && val) power = val;
    if (tagName === 'connectivity' && val) connectivity = val;
    if (tagName === 'relay' && val) relays.push(val);

    if (tagName === 'sensor') {
      // e.g. ["sensor", "temp", "Multi-TPMS"]
      if (val2) sensorType = val2;
      else if (val) sensorType = val;
    }
    if (tagName === 'sensor_status') {
      // e.g. ["sensor_status", "temp", "Multi-TPMS", "ok"]
      if (val3) sensorStatus = val3;
      else if (val2) sensorStatus = val2;
    }

    if (tagName === 'lat' && val && !isNaN(parseFloat(val))) lat = parseFloat(val);
    if (tagName === 'lon' && val && !isNaN(parseFloat(val))) lon = parseFloat(val);
    if (tagName === 'location' && val && val2) {
      if (!isNaN(parseFloat(val))) lat = parseFloat(val);
      if (!isNaN(parseFloat(val2))) lon = parseFloat(val2);
    }
  }

  // If geohash is present and lat/lon not set explicitly, decode geohash
  if (geohash && lat === 0 && lon === 0) {
    const decoded = decodeGeohash(geohash);
    lat = decoded.lat;
    lon = decoded.lon;
  }

  // Check if content has JSON fallback
  if (event.content && event.content.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(event.content);
      if (!name && parsed.name) name = parsed.name;
      if (!geohash && parsed.geohash) geohash = parsed.geohash;
      if (parsed.lat !== undefined && lat === 0) lat = parseFloat(parsed.lat);
      if (parsed.lon !== undefined && lon === 0) lon = parseFloat(parsed.lon);
    } catch {
      // Safe fallback
    }
  }

  if (!dTag) dTag = geohash ? `station-${geohash}` : `station-${event.pubkey.slice(0, 8)}`;
  if (!name) name = `TPMSTempNet Node [${geohash || dTag}]`;

  // TPMSTempNet identification
  if (
    sensorType.toLowerCase().includes('tpms') ||
    (description && description.toLowerCase().includes('tpms')) ||
    dTag.toLowerCase().includes('tpms') ||
    event.tags.some((t) => t[0] === 't' && t[1]?.toLowerCase() === 'tpmstempnet')
  ) {
    isTpmsStation = true;
  }

  return {
    id: event.id,
    pubkey: event.pubkey,
    dTag,
    name,
    description,
    geohash,
    lat,
    lon,
    power,
    connectivity,
    sensorType,
    sensorStatus,
    isTpmsStation,
    relays,
    createdAt: event.created_at,
    rawEvent: event,
  };
}

// Parse Kind 4223 (Telemetry Reading compliant with TPMSTempNet & relaying.earth)
export function parseKind4223(event: NostrEvent): ReadingData | null {
  if (event.kind !== 4223) return null;

  let dTag = '';
  let stationRef: string | undefined;
  let geohash: string | undefined;
  let tempC = 20.0;
  let sensorSource = 'Multi-TPMS';
  const topics: string[] = [];
  let humidity: number | undefined;
  let pressure_hpa: number | undefined;

  for (const tag of event.tags) {
    const [tagName, val, val2] = tag;
    if (tagName === 'd' && val) dTag = val;
    if (tagName === 'a' && val) stationRef = val;
    if (tagName === 'g' && val) geohash = val;
    if (tagName === 't' && val) topics.push(val);

    // Primary temperature tag in TPMSTempNet: ["temp", "24.5", "Multi-TPMS"]
    if (tagName === 'temp' && val && !isNaN(parseFloat(val))) {
      tempC = parseFloat(val);
      if (val2) sensorSource = val2;
    }
    // Atmospheric tags for regular weather stations
    if (tagName === 'humidity' && val && !isNaN(parseFloat(val))) {
      humidity = parseFloat(val);
    }
    if (tagName === 'pressure' && val && !isNaN(parseFloat(val))) {
      pressure_hpa = parseFloat(val);
    }
  }

  if (!dTag) dTag = 'reading';

  // Extract geohash from d-tag e.g. "tpms-temp-9q8yyk8"
  if (!geohash && dTag.startsWith('tpms-temp-')) {
    geohash = dTag.replace('tpms-temp-', '');
  }

  // Key user requirement:
  // "by default, each reading's event will have tpms-temp as the beginning of its d tag for easy indexing and filtering on the dashboard"
  const isTpms = dTag.toLowerCase().startsWith('tpms-temp');

  // Fallback to JSON content if published by legacy or third-party weather clients
  if (event.content && event.content.trim().startsWith('{')) {
    try {
      const data = JSON.parse(event.content);
      if (data.temperature !== undefined) tempC = parseFloat(data.temperature);
      if (data.temp !== undefined) tempC = parseFloat(data.temp);
      if (data.humidity !== undefined) humidity = parseFloat(data.humidity);
      if (data.pressure_hpa !== undefined) pressure_hpa = parseFloat(data.pressure_hpa);
    } catch {
      // Ignore
    }
  }

  // Decode geohash coordinates if available
  let lat: number | undefined;
  let lon: number | undefined;
  if (geohash) {
    const decoded = decodeGeohash(geohash);
    lat = decoded.lat;
    lon = decoded.lon;
  }

  return {
    id: event.id,
    pubkey: event.pubkey,
    dTag,
    isTpms,
    stationRef,
    geohash,
    lat,
    lon,
    createdAt: event.created_at,
    tempC,
    sensorSource,
    topics,
    weatherMetrics: {
      humidity,
      pressure_hpa,
    },
    rawEvent: event,
  };
}

// Convert temperature values
export function formatTemp(tempC: number, unit: 'C' | 'F' | 'both'): string {
  const cStr = `${tempC.toFixed(1)}°C`;
  const fVal = (tempC * 9) / 5 + 32;
  const fStr = `${fVal.toFixed(1)}°F`;

  if (unit === 'F') {
    return fStr;
  }
  if (unit === 'both') {
    return `${cStr} · ${fStr}`;
  }
  return cStr;
}

// Compact temperature display for map pin badges
export function formatTempPin(tempC: number, unit: 'C' | 'F' | 'both'): string {
  const cStr = `${tempC.toFixed(1)}°C`;
  const fVal = Math.round((tempC * 9) / 5 + 32);
  const fStr = `${fVal}°F`;

  if (unit === 'F') {
    return `${((tempC * 9) / 5 + 32).toFixed(1)}°F`;
  }
  if (unit === 'both') {
    return `${cStr} / ${fStr}`;
  }
  return cStr;
}

// Real-world Nostr visualizer: stations are populated exclusively from live relay events
export function getInitialSeedData(): StationWithReading[] {
  return [];
}

// Client-side Relay Pool Manager using browser WebSockets with background auto-reconnect & tab wake-up
export class NostrRelayPool {
  private sockets: Map<string, WebSocket> = new Map();
  private relayStatuses: Map<string, RelayInfo> = new Map();
  private onEventCallback?: (event: NostrEvent, relayUrl: string) => void;
  private onStatusChangeCallback?: (statuses: RelayInfo[]) => void;
  private subId = `sub_${Math.random().toString(36).substring(2, 9)}`;

  // Timestamp of the newest event received across all relays (for delta catch-up queries)
  private lastEventTimestamp: number = Math.floor(Date.now() / 1000) - 24 * 60 * 60;

  // Background retry & watchdog management
  private reconnectTimers: Map<string, ReturnType<typeof setTimeout>> = new Map();
  private reconnectAttempts: Map<string, number> = new Map();
  private watchdogTimer: ReturnType<typeof setInterval> | null = null;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private isDestroyed = false;

  constructor(
    relays: string[] = DEFAULT_RELAYS,
    onEvent?: (event: NostrEvent, relayUrl: string) => void,
    onStatusChange?: (statuses: RelayInfo[]) => void
  ) {
    this.onEventCallback = onEvent;
    this.onStatusChangeCallback = onStatusChange;

    // Attach browser lifecycle listeners for zero-delay wake-up when returning to pinned tab
    if (typeof window !== 'undefined') {
      document.addEventListener('visibilitychange', this.onVisibilityChange);
      window.addEventListener('focus', this.onFocus);
      window.addEventListener('online', this.onOnline);
    }

    relays.forEach((url) => {
      this.relayStatuses.set(url, {
        url,
        status: 'connecting',
        eventsReceived: 0,
      });
      this.connectRelay(url);
    });

    // Start background health watchdog (audits socket states every 5s)
    this.startWatchdog();

    // Start idle heartbeat (pings every 30s to prevent reverse proxy/relay timeouts)
    this.startHeartbeat();
  }

  private onVisibilityChange = () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
      this.wakeUpAndAudit();
    }
  };

  private onFocus = () => {
    this.wakeUpAndAudit();
  };

  private onOnline = () => {
    this.wakeUpAndAudit();
  };

  // Immediate zero-delay audit: reconnect any dropped/stale sockets and refresh delta subscriptions
  public wakeUpAndAudit() {
    if (this.isDestroyed) return;

    this.relayStatuses.forEach((_status, url) => {
      const ws = this.sockets.get(url);
      const isOpen = ws && ws.readyState === WebSocket.OPEN;
      const isConnecting = ws && ws.readyState === WebSocket.CONNECTING;

      if (!isOpen && !isConnecting) {
        // Clear any scheduled delayed backoff and connect immediately
        this.clearReconnectTimer(url);
        this.connectRelay(url, true);
      } else if (isOpen && ws) {
        // Re-assert delta subscription in case tab slept and missed pushed events
        this.sendSubscription(url, ws);
      }
    });
  }

  public resubscribe() {
    this.subId = `sub_${Math.random().toString(36).substring(2, 9)}`;
    this.wakeUpAndAudit();
  }

  private notifyStatus() {
    if (this.onStatusChangeCallback) {
      this.onStatusChangeCallback(Array.from(this.relayStatuses.values()));
    }
  }

  private clearReconnectTimer(url: string) {
    const timer = this.reconnectTimers.get(url);
    if (timer) {
      clearTimeout(timer);
      this.reconnectTimers.delete(url);
    }
  }

  // Automatic backoff reconnection scheduler
  private scheduleReconnect(url: string, immediate = false) {
    if (this.isDestroyed) return;
    this.clearReconnectTimer(url);

    if (immediate) {
      this.reconnectAttempts.set(url, 0);
      this.connectRelay(url);
      return;
    }

    const attempts = (this.reconnectAttempts.get(url) || 0) + 1;
    this.reconnectAttempts.set(url, attempts);

    // Jittered exponential backoff: 1.5s, 3s, 6s, 12s, capped at 15s
    const baseDelay = Math.min(1500 * Math.pow(1.5, Math.min(attempts - 1, 6)), 15000);
    const jitter = Math.random() * 800;
    const delay = baseDelay + jitter;

    const timer = setTimeout(() => {
      this.reconnectTimers.delete(url);
      if (!this.isDestroyed) {
        this.connectRelay(url);
      }
    }, delay);

    this.reconnectTimers.set(url, timer);
  }

  // Delta catch-up subscription: fetches since (lastEventTimestamp - 60s) or fallback to 24h
  private sendSubscription(url: string, ws: WebSocket) {
    if (ws.readyState !== WebSocket.OPEN) return;
    try {
      const nowSec = Math.floor(Date.now() / 1000);
      const fallback24h = nowSec - 24 * 60 * 60;
      const sinceSec = this.lastEventTimestamp > fallback24h
        ? Math.max(fallback24h, this.lastEventTimestamp - 60)
        : fallback24h;

      const filterStations = {
        kinds: [16158],
        limit: 100,
      };
      const filterTelemetry = {
        kinds: [4223],
        since: sinceSec,
        limit: 250,
      };

      const reqMessage = JSON.stringify(['REQ', this.subId, filterStations, filterTelemetry]);
      ws.send(reqMessage);
    } catch (err) {
      console.warn(`Failed to send subscription on ${url}`, err);
    }
  }

  public connectRelay(url: string, isInstant = false) {
    if (this.isDestroyed) return;
    this.clearReconnectTimer(url);

    const existing = this.sockets.get(url);
    if (existing) {
      if (existing.readyState === WebSocket.OPEN) {
        this.sendSubscription(url, existing);
        return;
      }
      if (existing.readyState === WebSocket.CONNECTING) {
        return;
      }
      try {
        existing.close();
      } catch {
        // Safe close
      }
    }

    try {
      const startTime = Date.now();
      const ws = new WebSocket(url);
      this.sockets.set(url, ws);

      const status = this.relayStatuses.get(url) || { url, status: 'connecting', eventsReceived: 0 };
      status.status = 'connecting';
      this.relayStatuses.set(url, status);
      this.notifyStatus();

      ws.onopen = () => {
        const latency = Date.now() - startTime;
        status.status = 'connected';
        status.latencyMs = latency;
        this.reconnectAttempts.set(url, 0);
        this.notifyStatus();

        // Subscribe with delta catch-up
        this.sendSubscription(url, ws);
      };

      ws.onmessage = (e) => {
        try {
          const data = JSON.parse(e.data);
          if (Array.isArray(data)) {
            const [type, _sub, event] = data;
            if (type === 'EVENT' && event && event.kind) {
              status.eventsReceived++;

              // Update delta tracking timestamp
              const eventCreatedAt = event.created_at || Math.floor(Date.now() / 1000);
              if (eventCreatedAt > this.lastEventTimestamp) {
                this.lastEventTimestamp = eventCreatedAt;
              }

              this.notifyStatus();
              if (this.onEventCallback) {
                this.onEventCallback(event as NostrEvent, url);
              }
            }
          }
        } catch {
          // Ignore non-json frames
        }
      };

      ws.onerror = () => {
        status.status = 'error';
        this.notifyStatus();
        this.scheduleReconnect(url, isInstant);
      };

      ws.onclose = () => {
        status.status = 'disconnected';
        this.notifyStatus();
        this.scheduleReconnect(url, isInstant);
      };
    } catch {
      const status = this.relayStatuses.get(url) || { url, status: 'error', eventsReceived: 0 };
      status.status = 'error';
      this.notifyStatus();
      this.scheduleReconnect(url, isInstant);
    }
  }

  // Background watchdog: periodically checks if any relay unexpectedly dropped without firing onclose
  private startWatchdog() {
    if (this.watchdogTimer) clearInterval(this.watchdogTimer);
    this.watchdogTimer = setInterval(() => {
      if (this.isDestroyed) return;
      this.relayStatuses.forEach((_status, url) => {
        const ws = this.sockets.get(url);
        const isOpen = ws && ws.readyState === WebSocket.OPEN;
        const isConnecting = ws && ws.readyState === WebSocket.CONNECTING;

        if (!isOpen && !isConnecting && !this.reconnectTimers.has(url)) {
          this.scheduleReconnect(url, false);
        }
      });
    }, 5000);
  }

  // Heartbeat: keeps sockets alive by re-asserting current filter every 30s
  private startHeartbeat() {
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
    this.heartbeatTimer = setInterval(() => {
      if (this.isDestroyed) return;
      this.sockets.forEach((ws, url) => {
        if (ws.readyState === WebSocket.OPEN) {
          try {
            this.sendSubscription(url, ws);
          } catch {
            this.scheduleReconnect(url, true);
          }
        }
      });
    }, 30000);
  }

  public addRelay(url: string) {
    if (!this.relayStatuses.has(url)) {
      this.relayStatuses.set(url, {
        url,
        status: 'connecting',
        eventsReceived: 0,
      });
      this.connectRelay(url);
    }
  }

  public getStatuses(): RelayInfo[] {
    return Array.from(this.relayStatuses.values());
  }

  public broadcastEvent(event: NostrEvent): { sentCount: number; relays: string[] } {
    let sentCount = 0;
    const sentRelays: string[] = [];
    const message = JSON.stringify(['EVENT', event]);

    this.sockets.forEach((ws, url) => {
      if (ws.readyState === WebSocket.OPEN) {
        try {
          ws.send(message);
          sentCount++;
          sentRelays.push(url);
        } catch (err) {
          console.warn(`Failed to broadcast to ${url}`, err);
        }
      }
    });

    return { sentCount, relays: sentRelays };
  }

  public destroy() {
    this.isDestroyed = true;

    if (typeof window !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisibilityChange);
      window.removeEventListener('focus', this.onFocus);
      window.removeEventListener('online', this.onOnline);
    }

    if (this.watchdogTimer) {
      clearInterval(this.watchdogTimer);
      this.watchdogTimer = null;
    }

    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }

    this.reconnectTimers.forEach((timer) => clearTimeout(timer));
    this.reconnectTimers.clear();

    this.sockets.forEach((ws) => {
      try {
        ws.close();
      } catch {
        // Safe close
      }
    });
    this.sockets.clear();
  }
}

// Publish real event compliant with TPMSTempNet & relaying.earth
export async function signAndBroadcastNostrEvent(
  eventTemplate: {
    kind: number;
    tags: string[][];
    content: string;
    created_at?: number;
  },
  account: AuthAccount,
  pool: NostrRelayPool
): Promise<{ event: NostrEvent; sentCount: number; relays: string[] }> {
  const created_at = eventTemplate.created_at || Math.floor(Date.now() / 1000);
  const fullTemplate = {
    ...eventTemplate,
    created_at,
  };

  let signedEvent: NostrEvent;

  if (account.secretKeyBytes) {
    const verified = finalizeEvent(fullTemplate, account.secretKeyBytes);
    signedEvent = verified as NostrEvent;
  } else if (
    account.type === 'nip07' &&
    typeof window !== 'undefined' &&
    (window as unknown as { nostr?: { signEvent: (e: unknown) => Promise<NostrEvent> } }).nostr
  ) {
    const nostrWindow = (window as unknown as { nostr: { signEvent: (e: unknown) => Promise<NostrEvent> } }).nostr;
    signedEvent = await nostrWindow.signEvent(fullTemplate);
  } else {
    throw new Error('No secret key or NIP-07 extension available to sign event.');
  }

  const broadcastRes = pool.broadcastEvent(signedEvent);
  return {
    event: signedEvent,
    sentCount: broadcastRes.sentCount,
    relays: broadcastRes.relays,
  };
}
