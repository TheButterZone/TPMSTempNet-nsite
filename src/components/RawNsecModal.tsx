/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AuthAccount } from '../types/nostr';
import { parseNsecInput, generateTemporaryAccount } from '../lib/nostr';
import { KeyRound, ShieldAlert, Zap, LogOut, Check, X, Eye } from 'lucide-react';

interface RawNsecModalProps {
  isOpen: boolean;
  onClose: () => void;
  account: AuthAccount | null;
  onSetAccount: (account: AuthAccount | null) => void;
}

export const RawNsecModal: React.FC<RawNsecModalProps> = ({
  isOpen,
  onClose,
  account,
  onSetAccount,
}) => {
  const [nsecInput, setNsecInput] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [showSecret, setShowSecret] = useState(false);

  if (!isOpen) return null;

  const handleLoginNsec = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    try {
      const parsed = parseNsecInput(nsecInput);
      onSetAccount({
        type: 'nsec',
        pubkeyHex: parsed.pubkeyHex,
        npub: parsed.npub,
        nsec: parsed.rawNsec,
        secretKeyBytes: parsed.secretKey,
      });
      setNsecInput('');
      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to parse nsec. Please check format.');
      }
    }
  };

  const handleGenerateEphemeral = () => {
    const tempAcc = generateTemporaryAccount();
    onSetAccount(tempAcc);
    onClose();
  };

  const handleNip07Login = async () => {
    setErrorMessage('');
    if (typeof window === 'undefined' || !(window as unknown as { nostr?: { getPublicKey: () => Promise<string> } }).nostr) {
      setErrorMessage('NIP-07 browser extension (e.g. Alby, nos2x) not detected in this window.');
      return;
    }

    try {
      const nostr = (window as unknown as { nostr: { getPublicKey: () => Promise<string> } }).nostr;
      const pubkeyHex = await nostr.getPublicKey();
      const { npubEncode } = await import('nostr-tools/nip19');
      const npub = npubEncode(pubkeyHex);

      onSetAccount({
        type: 'nip07',
        pubkeyHex,
        npub,
      });
      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(`NIP-07 error: ${err.message}`);
      } else {
        setErrorMessage('Failed to connect with NIP-07 extension.');
      }
    }
  };

  const handleLogout = () => {
    onSetAccount(null);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-950 border border-slate-800 rounded-xl w-full max-w-lg shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-cyan-400" />
            <h2 className="text-base font-bold text-slate-100">
              Developer Test Signer (Optional)
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5 text-xs text-slate-300 font-sans">
          {/* Read-Only Architecture Notice */}
          <div className="bg-slate-900 border border-cyan-900/30 rounded-lg p-3 text-[11px] text-slate-300">
            <span className="font-semibold text-cyan-300">No Login Required: </span>
            This nsite is 100% public and read-only. Real TPMSTempNet nodes broadcast directly to relays using background Python WebSockets. You only need a key here if you want to manually test-broadcast simulated events from this browser.
          </div>

          {/* Current Auth Status */}
          {account ? (
            <div className="bg-slate-900 border border-emerald-900/40 rounded-lg p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-emerald-400 flex items-center gap-1.5">
                  <Check className="w-4 h-4" />
                  Test Signer Active ({account.type.toUpperCase()})
                </span>
                <button
                  onClick={handleLogout}
                  className="px-2 py-1 bg-rose-950/60 hover:bg-rose-900 border border-rose-800 text-rose-300 rounded transition-colors flex items-center gap-1"
                >
                  <LogOut className="w-3 h-3" />
                  <span>Disconnect</span>
                </button>
              </div>

              <div className="font-mono text-slate-400 pt-1">
                <div>npub: <span className="text-slate-200">{account.npub}</span></div>
                {account.nsec && (
                  <div className="mt-1 flex items-center justify-between">
                    <span>nsec: <span className="text-amber-400">{showSecret ? account.nsec : '••••••••••••••••••••••••'}</span></span>
                    <button
                      type="button"
                      onClick={() => setShowSecret(!showSecret)}
                      className="text-slate-400 hover:text-slate-200 p-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* Raw nsec Form */}
              <form onSubmit={handleLoginNsec} className="space-y-3">
                <div>
                  <label className="block text-slate-200 font-semibold mb-1">
                    Raw nsec Private Key (Optional Test Signer)
                  </label>
                  <p className="text-slate-400 text-[11px] mb-2">
                    Enter an <code className="text-amber-300">nsec1...</code> or 64-char hex key.
                    Since this is a client-side Nostr nsite, keys never leave your browser.
                  </p>
                  <input
                    type="password"
                    value={nsecInput}
                    onChange={(e) => setNsecInput(e.target.value)}
                    placeholder="nsec1..."
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-500 font-mono text-xs"
                  />
                </div>

                {errorMessage && (
                  <div className="p-2.5 rounded bg-rose-950/60 border border-rose-800 text-rose-300 text-xs">
                    {errorMessage}
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-lg transition-colors shadow-sm"
                >
                  Log in with Raw nsec
                </button>
              </form>

              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-slate-800"></div>
                <span className="flex-shrink mx-3 text-slate-500 font-mono text-[10px] uppercase">
                  or alternative auth
                </span>
                <div className="flex-grow border-t border-slate-800"></div>
              </div>

              {/* Alternative Auth options */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleGenerateEphemeral}
                  className="p-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-left transition-colors"
                >
                  <div className="font-semibold text-slate-200 flex items-center gap-1.5 mb-1">
                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                    <span>Generate Demo Key</span>
                  </div>
                  <div className="text-[11px] text-slate-400 leading-tight">
                    Instant ephemeral key for testing telemetry publishing.
                  </div>
                </button>

                <button
                  type="button"
                  onClick={handleNip07Login}
                  className="p-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-left transition-colors"
                >
                  <div className="font-semibold text-slate-200 flex items-center gap-1.5 mb-1">
                    <KeyRound className="w-3.5 h-3.5 text-cyan-400" />
                    <span>NIP-07 Extension</span>
                  </div>
                  <div className="text-[11px] text-slate-400 leading-tight">
                    Sign events via Alby, nos2x, or Amber.
                  </div>
                </button>
              </div>

              {/* Nsite Free Hosting Security Note */}
              <div className="bg-slate-900/60 border border-slate-800/80 rounded-lg p-3 text-[11px] text-slate-400 flex gap-2.5">
                <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-slate-300">Free Nsite Client Security: </span>
                  This web app is designed to run statically on free Nostr nsite hosts. No centralized server has access to your keys. Only enter keys on trusted client hosts.
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
