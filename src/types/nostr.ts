/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface NostrEvent {
  id: string;
  pubkey: string;
  created_at: number;
  kind: number;
  tags: string[][];
  content: string;
  sig: string;
}

export interface StationMetadata {
  id: string; // Event ID
  pubkey: string;
  dTag: string; // Station identifier
  name: string;
  description?: string;
  geohash?: string;
  lat: number;
  lon: number;
  power?: string; // e.g. "mains", "battery", "solar"
  connectivity?: string; // e.g. "ethernet", "wifi"
  sensorType: string; // e.g. "Multi-TPMS", "ambient", "BME280"
  sensorStatus: string; // e.g. "ok"
  isTpmsStation: boolean; // True if Multi-TPMS or tpms in tags
  relays?: string[];
  createdAt: number;
  rawEvent: NostrEvent;
}

export interface ReadingData {
  id: string; // Event ID
  pubkey: string;
  dTag: string; // E.g. "tpms-temp-9q8yyk8" or "weather-summit"
  isTpms: boolean; // true if dTag.toLowerCase().startsWith('tpms-temp')
  stationRef?: string; // "16158:<pubkey>:"
  geohash?: string; // extracted from dTag or g tag
  lat?: number;
  lon?: number;
  createdAt: number;
  tempC: number; // Primary temperature in Celsius from ["temp", value, sensor]
  sensorSource: string; // e.g. "Multi-TPMS", "BME280"
  topics: string[]; // ["weather", "urbanheatisland", "tpmstempnet"]
  weatherMetrics?: {
    humidity?: number;
    pressure_hpa?: number;
    wind_speed?: number;
  };
  rawEvent: NostrEvent;
}

export interface StationWithReading {
  station: StationMetadata;
  latestReading?: ReadingData;
  readingHistory: ReadingData[];
}

export type FilterMode = 'tpms' | 'weather' | 'all';
export type TempUnit = 'C' | 'F' | 'both';
export type PressureUnit = 'psi' | 'bar' | 'hPa';

export interface FilterSettings {
  mode: FilterMode;
  searchQuery: string;
  tempUnit: TempUnit;
  selectedStationId?: string | null;
}

export interface RelayInfo {
  url: string;
  status: 'connected' | 'connecting' | 'disconnected' | 'error';
  eventsReceived: number;
  latencyMs?: number;
}

export interface AuthAccount {
  type: 'nsec' | 'nip07' | 'temporary' | 'read-only';
  pubkeyHex: string;
  npub: string;
  nsec?: string;
  secretKeyBytes?: Uint8Array;
}
