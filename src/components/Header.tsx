/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { RelayInfo } from '../types/nostr';
import { Radio, Globe, Layers, ExternalLink } from 'lucide-react';

interface HeaderProps {
  onOpenRelays: () => void;
  onOpenDirectory: () => void;
  onOpenNsiteGuide: () => void;
  relays: RelayInfo[];
  activeNavTab: 'map' | 'directory';
  setActiveNavTab: (tab: 'map' | 'directory') => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenRelays,
  onOpenDirectory,
  onOpenNsiteGuide,
  relays,
  activeNavTab,
  setActiveNavTab,
}) => {
  const connectedRelayCount = relays.filter((r) => r.status === 'connected').length;
  const isAnyConnecting = relays.some((r) => r.status === 'connecting');
  const isAllConnected = connectedRelayCount === relays.length && relays.length > 0;

  return (
    <div className="flex flex-col shrink-0 z-30">
      {/* Top Hairline Thermal Spectrum */}
      <div className="h-[2px] w-full thermal-hairline shrink-0" />

      <header className="h-14 bg-[#090b14]/95 border-b border-[#1c2236] px-4 md:px-6 flex items-center justify-between gap-8 shrink-0 shadow-lg">
        {/* Zone 1: Thermal spectrum wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              setActiveNavTab('map');
            }}
            className="text-base font-semibold tracking-tight text-slate-100 hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 flex items-center gap-2.5 group"
          >
            {/* Multi-Temperature Thermal Bars */}
            <div className="flex items-center gap-0.5" title="Deep Thermal Infrared Spectrum">
              <span className="w-1 h-3 rounded-full bg-cyan-400 opacity-80"></span>
              <span className="w-1 h-4 rounded-full bg-emerald-400 opacity-90"></span>
              <span className="w-1.5 h-5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(245,158,11,0.6)]"></span>
              <span className="w-1 h-4 rounded-full bg-orange-500 opacity-90"></span>
              <span className="w-1 h-3 rounded-full bg-rose-500 opacity-80"></span>
            </div>
            <span className="font-bold tracking-tight bg-gradient-to-r from-slate-100 via-amber-100 to-amber-300 bg-clip-text text-transparent">
              TPMSTempNet
            </span>
          </a>
        </div>

        {/* Zone 2: Navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
          <button
            onClick={() => setActiveNavTab('map')}
            className={`transition-all whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              activeNavTab === 'map'
                ? 'text-amber-400 font-semibold drop-shadow-[0_0_8px_rgba(245,158,11,0.4)]'
                : 'hover:text-slate-200'
            }`}
          >
            <Globe className="w-4 h-4" />
            <span>World Map</span>
          </button>

          <button
            onClick={onOpenDirectory}
            className={`transition-all whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              activeNavTab === 'directory'
                ? 'text-amber-400 font-semibold drop-shadow-[0_0_8px_rgba(245,158,11,0.4)]'
                : 'hover:text-slate-200'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Stations Directory</span>
          </button>

          <button
            onClick={onOpenRelays}
            className="hover:text-slate-200 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
            title="View live Nostr relay pool and auto-reconnection status"
          >
            <Radio
              className={`w-4 h-4 transition-colors ${
                isAnyConnecting
                  ? 'text-amber-400 animate-pulse'
                  : isAllConnected
                  ? 'text-emerald-400'
                  : connectedRelayCount > 0
                  ? 'text-cyan-400'
                  : 'text-rose-400 animate-pulse'
              }`}
            />
            <span>
              Live Relays{' '}
              <span
                className={`font-mono font-semibold ${
                  isAllConnected
                    ? 'text-emerald-400'
                    : isAnyConnecting
                    ? 'text-amber-300'
                    : connectedRelayCount > 0
                    ? 'text-cyan-400'
                    : 'text-rose-400'
                }`}
              >
                ({connectedRelayCount}/{relays.length})
              </span>
            </span>
          </button>

          <button
            onClick={onOpenNsiteGuide}
            className="hover:text-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            Nsite Guide
          </button>
        </nav>

        {/* Zone 3: Prominent Hardware CTA to Feed Real Readings */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href="https://github.com/TheButterZone/TPMSTempNet"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-1.5 text-xs font-bold rounded-lg bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 transition-all flex items-center gap-2 thermal-cta-glow active:scale-95"
            title="Deploy a hardware node with TPMSTempNet (Python + RTL-SDR)"
          >
            <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
            </svg>
            <span className="whitespace-nowrap">Feed Readings (Python + RTL-SDR)</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-75 shrink-0" />
          </a>
        </div>
      </header>
    </div>
  );
};
