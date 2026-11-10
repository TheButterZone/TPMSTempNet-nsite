/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { X, Globe, Terminal, Copy, Check, ShieldCheck, Zap, MapPin } from 'lucide-react';

interface NsiteGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NsiteGuideModal: React.FC<NsiteGuideModalProps> = ({ isOpen, onClose }) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!isOpen) return null;

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const nsiteCliCommand = `# 1. Build the production static client bundle
npm run build

# 2. Upload to Nostr Nsite (via free nsite / Blossom / IPFS)
nsite upload ./dist --sec <your-nsec-or-identity>
`;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 font-sans text-xs">
      <div className="bg-[#090b14] border border-[#1c2236] rounded-xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden text-slate-200">
        {/* Top Hairline Thermal Spectrum */}
        <div className="h-[2px] w-full thermal-hairline shrink-0" />

        {/* Header */}
        <div className="p-4 bg-[#0d101e] border-b border-[#1c2236] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-amber-400" />
            <h2 className="text-base font-bold text-slate-100">
              Free Nostr Nsite Deployment Guide
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded text-slate-400 hover:text-slate-200 hover:bg-[#161b2e] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 flex-1 overflow-y-auto space-y-4">
          <div className="bg-[#0d101e] border border-[#1e2640] rounded-xl p-3.5 space-y-2">
            <div className="font-semibold text-amber-300 flex items-center gap-1.5 text-sm">
              <Zap className="w-4 h-4 text-amber-400" />
              <span>Zero-Backend, Purely Client-Side Architecture</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              This application is built 100% serverless and static. It connects directly from the user's web browser to public Nostr relays over WebSockets, using a FOSS Leaflet map that requires zero proprietary API keys.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2">
              <Terminal className="w-4 h-4 text-amber-400" />
              <span>Deploying to Free Nsite Hosts</span>
            </h3>
            <p className="text-slate-400 leading-relaxed">
              You can deploy this app to any free Nostr Nsite platform (such as <code className="text-amber-300">shakespeare.diy, nsite.run</code>, Blossom servers, IPFS gateways, or static web hosts).
            </p>

            <div className="relative bg-slate-900 border border-slate-800 rounded-lg p-3 font-mono text-[11px] text-slate-200">
              <button
                onClick={() => copyToClipboard(nsiteCliCommand, 'nsite_cli')}
                className="absolute right-2.5 top-2.5 px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded text-slate-300 flex items-center gap-1"
              >
                {copiedId === 'nsite_cli' ? (
                  <Check className="w-3 h-3 text-emerald-400" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
                <span>Copy</span>
              </button>
              <pre className="overflow-x-auto pr-16">{nsiteCliCommand}</pre>
            </div>
          </div>

          {/* Prominent TPMSTempNet GitHub Reference */}
          <div className="bg-amber-950/40 border border-amber-600/60 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="font-bold text-amber-300 text-sm flex items-center gap-2">
                <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                </svg>
                <span>Feed Real Readings: TPMSTempNet Hardware Node</span>
              </span>
              <a
                href="https://github.com/TheButterZone/TPMSTempNet"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded text-xs inline-flex items-center gap-1.5 shadow-sm transition-colors"
              >
                <span>github.com/TheButterZone/TPMSTempNet</span>
                <Globe className="w-3.5 h-3.5" />
              </a>
            </div>
            <p className="text-slate-300 leading-relaxed text-xs">
              Anyone with an inexpensive RTL-SDR dongle and a Python-compatible computer can feed authentic tire temperature data to the network. Follow the instructions in the GitHub repository's README, to publish Kind 16158 metadata and Kind 4223 telemetry events directly to Nostr relays.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Zero-Relay-Traffic Testing & Zero Authentication</span>
            </h3>
            <div className="space-y-2.5 text-slate-300 bg-slate-900/60 border border-slate-800 rounded-xl p-3.5 text-xs">
              <p>
                <strong className="text-slate-100">100% Read-Only Client:</strong> This nsite is an open public visualizer. No login, key entry, or account is ever required. Anyone can view stations, track temperatures, and monitor live WebSocket relays immediately.
              </p>
              <p>
                <strong className="text-slate-100">Preserving Relay Cleanliness:</strong> Nostr relays (such as <code className="text-cyan-300">wss://relay.relaying.earth</code>) retain events indefinitely. To prevent polluting production relays with test artifacts, this nsite's GUI sandbox tests schemas and geohash rendering <strong>strictly in local browser memory without touching any relay</strong>.
              </p>
            </div>
          </div>

          {/* Geohash Precision & Relay Independence Specification */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2.5">
            <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2">
              <MapPin className="w-4 h-4 text-cyan-400" />
              <span>Geohash Precision: Relays vs. TPMSTempNet Defaults</span>
            </h3>
            <div className="space-y-2 text-slate-300 text-xs leading-relaxed">
              <p>
                <strong className="text-cyan-300">relaying.earth & Nostr Relays Accept Any Precision:</strong> Relays do not mandate or restrict geohash lengths. Standard Nostr tag filters (<code className="text-cyan-300">#g</code>) perform prefix or exact string matching on whatever length is broadcast (from regional level 4 to high-resolution level 8 or 9).
              </p>
              <p>
                <strong className="text-amber-300">Precision 7 is the TPMSTempNet Default:</strong> In <code className="text-amber-300">TPMSTempNet</code> / <code className="text-amber-300">nostr_publisher.py</code>, geohash precision 7 is the built-in default (~153m × 153m bounding box, ±76m). This was chosen intentionally to protect homeowner and driveway privacy while still delivering hyper-local asphalt temperature resolution.
              </p>
              <p>
                <strong className="text-emerald-300">Configurable in weewx.conf:</strong> Station operators who wish to broadcast broader city-level hashes (e.g. precision 5 for ~4.9 km or precision 6 for ~1.2 km) or tighter resolution can simply override this setting in their <code className="text-emerald-400 font-mono">weewx.conf</code> configuration file.
              </p>
            </div>
          </div>

          <div className="bg-slate-900/40 border border-slate-800 rounded-lg p-3 text-slate-400 text-[11px]">
            <span className="font-semibold text-slate-300">TPMSTempNet Event Specifications: </span>
            Stations publish Kind 16158 profiles with empty content and geohashes (<code className="text-cyan-300">g</code> tag). Sensors publish Kind 4223 telemetry with empty content, <code className="text-amber-300">d</code> tags starting with <code className="text-amber-300">tpms-temp-[geohash]</code>, and <code className="text-amber-300">["temp", value, "Multi-TPMS"]</code> tags.
          </div>
        </div>
      </div>
    </div>
  );
};
