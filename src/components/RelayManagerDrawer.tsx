/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { RelayInfo } from '../types/nostr';
import { NostrRelayPool } from '../lib/nostr';
import { Radio, Plus, X, RefreshCw } from 'lucide-react';

interface RelayManagerDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  relays: RelayInfo[];
  pool: NostrRelayPool;
}

export const RelayManagerDrawer: React.FC<RelayManagerDrawerProps> = ({
  isOpen,
  onClose,
  relays,
  pool,
}) => {
  const [newRelayUrl, setNewRelayUrl] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleAddRelay = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const trimmed = newRelayUrl.trim();
    if (!trimmed.startsWith('ws://') && !trimmed.startsWith('wss://')) {
      setErrorMsg('Relay address must start with wss:// or ws://');
      return;
    }

    pool.addRelay(trimmed);
    setNewRelayUrl('');
  };

  const handleReconnect = (url: string) => {
    pool.connectRelay(url);
  };

  return (
    <div className="fixed inset-y-0 right-0 w-full sm:w-[420px] bg-[#090b14] border-l border-[#1c2236] shadow-2xl z-50 flex flex-col overflow-hidden text-xs font-sans">
      {/* Header */}
      <div className="p-4 bg-[#0d101e] border-b border-[#1c2236] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Radio className="w-4 h-4 text-amber-400" />
          <h2 className="text-base font-bold text-slate-100">
            Live Nostr Relays
          </h2>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded text-slate-400 hover:text-slate-200 hover:bg-[#161b2e] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="p-4 flex-1 overflow-y-auto space-y-4">
        {/* Info */}
        <p className="text-slate-400 leading-relaxed">
          The dashboard subscribes in real time via browser WebSockets to public Nostr relays for{' '}
          <code className="text-cyan-300 font-mono">kind: 16158</code> (stations) and{' '}
          <code className="text-amber-300 font-mono">kind: 4223</code> (telemetry readings).
        </p>

        {/* Add Relay */}
        <form onSubmit={handleAddRelay} className="space-y-2">
          <label className="block text-slate-300 font-semibold font-mono text-[11px] uppercase">
            Add Custom Relay
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={newRelayUrl}
              onChange={(e) => setNewRelayUrl(e.target.value)}
              placeholder="wss://relay.example.com"
              className="flex-1 bg-[#060810] border border-[#1e2640] rounded px-3 py-1.5 text-slate-200 placeholder-slate-600 focus:outline-none focus:border-amber-500 font-mono text-xs"
            />
            <button
              type="submit"
              className="px-3 py-1.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-bold rounded flex items-center gap-1 transition-all shadow-[0_0_10px_rgba(245,158,11,0.3)]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
          {errorMsg && <div className="text-rose-400 text-[11px]">{errorMsg}</div>}
        </form>

        {/* Relay List */}
        <div className="space-y-2 pt-2">
          <div className="text-slate-400 font-mono text-[11px] uppercase tracking-wider font-semibold">
            Active Relay Pool ({relays.length})
          </div>

          {relays.map((r) => {
            let statusColor = 'text-amber-400 border-amber-900/60 bg-amber-950/40';
            if (r.status === 'connected') statusColor = 'text-emerald-400 border-emerald-900/60 bg-emerald-950/40';
            if (r.status === 'error' || r.status === 'disconnected') statusColor = 'text-rose-400 border-rose-900/60 bg-rose-950/40';

            return (
              <div
                key={r.url}
                className="bg-[#0d101e] border border-[#1e2640] rounded-lg p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-slate-200 font-semibold truncate">
                    {r.url}
                  </span>
                  <span
                    className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded border ${statusColor}`}
                  >
                    {r.status}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono pt-1 border-t border-[#1e2640]">
                  <div>
                    Events: <span className="text-slate-200 font-bold tabular-nums">{r.eventsReceived}</span>
                  </div>
                  {r.latencyMs !== undefined && (
                    <div>
                      Ping: <span className="text-amber-400 tabular-nums">{r.latencyMs}ms</span>
                    </div>
                  )}
                  <button
                    onClick={() => handleReconnect(r.url)}
                    className="p-1 hover:bg-[#161b2e] text-slate-400 hover:text-slate-200 rounded transition-colors"
                    title="Reconnect"
                  >
                    <RefreshCw className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
