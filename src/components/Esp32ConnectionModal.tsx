import React, { useState, useEffect } from 'react';
import { X, Wifi, WifiOff, RefreshCw } from 'lucide-react';
import { ConnectionStatus, Esp32Config } from '../types/agribot';

interface Esp32ConnectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: Esp32Config;
  status: ConnectionStatus;
  errorMessage: string | null;
  lastUpdated: number | null;
  onConnect: (newConfig: Esp32Config) => void;
  onDisconnect: () => void;
}

export const Esp32ConnectionModal: React.FC<Esp32ConnectionModalProps> = ({
  isOpen,
  onClose,
  config,
  status,
  errorMessage,
  lastUpdated,
  onConnect,
  onDisconnect,
}) => {
  const [draft, setDraft] = useState<Esp32Config>(config);

  useEffect(() => {
    if (isOpen) {
      setDraft(config);
    }
  }, [isOpen, config]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConnect({
      ...draft,
      endpointUrl: draft.endpointUrl.trim(),
      pollIntervalMs: Math.max(1000, Math.min(60000, Number(draft.pollIntervalMs) || 3000)),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2E1B]/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="esp32-modal-title"
    >
      <div className="glass-panel-solid w-full max-w-xl rounded-2xl p-6 text-[#0B2E1B] sm:p-7">
        <div className="flex items-start justify-between gap-4 border-b border-[#228B45]/15 pb-4">
          <div>
            <h2 id="esp32-modal-title" className="font-display text-xl font-semibold">
              ESP32 Connection Settings
            </h2>
            <p className="mt-1 text-xs text-[#3E5C4A]">
              Stream live telemetry and dispatch robot commands directly from your ESP32 controller.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#3E5C4A] transition-colors hover:bg-[#DDF3DF]/70 hover:text-[#0B2E1B]"
            aria-label="Close ESP32 connection dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#123D26]">
              Controller Endpoint URL
            </label>
            <input
              type="text"
              value={draft.endpointUrl}
              onChange={(e) => setDraft({ ...draft, endpointUrl: e.target.value })}
              placeholder={
                draft.protocol === 'ws' ? 'ws://192.168.1.50/ws' : 'http://192.168.1.50'
              }
              className="w-full rounded-xl border border-[#228B45]/25 bg-white px-3.5 py-2.5 font-mono text-sm text-[#0B2E1B] outline-none transition-colors focus:border-[#228B45] focus:ring-2 focus:ring-[#55B76A]/25"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#123D26]">
                Protocol
              </label>
              <div className="flex gap-1 rounded-xl bg-[#F4F7F4] p-1">
                {(['http', 'ws'] as const).map((proto) => (
                  <button
                    key={proto}
                    type="button"
                    onClick={() => setDraft({ ...draft, protocol: proto })}
                    className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                      draft.protocol === proto
                        ? 'bg-[#123D26] text-white'
                        : 'text-[#3E5C4A] hover:text-[#0B2E1B]'
                    }`}
                  >
                    {proto === 'http' ? 'HTTP Polling' : 'WebSocket'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#123D26]">
                Poll Interval (ms)
              </label>
              <input
                type="number"
                min={1000}
                max={60000}
                step={500}
                disabled={draft.protocol === 'ws'}
                value={draft.pollIntervalMs}
                onChange={(e) =>
                  setDraft({ ...draft, pollIntervalMs: Number(e.target.value) || 3000 })
                }
                className="w-full rounded-xl border border-[#228B45]/25 bg-white px-3.5 py-2.5 font-mono text-sm tabular-nums text-[#0B2E1B] outline-none transition-colors focus:border-[#228B45] disabled:bg-[#F4F7F4] disabled:text-[#6B8575]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#123D26]">
                Telemetry Path
              </label>
              <input
                type="text"
                value={draft.telemetryPath}
                onChange={(e) => setDraft({ ...draft, telemetryPath: e.target.value })}
                placeholder="/status"
                className="w-full rounded-xl border border-[#228B45]/25 bg-white px-3.5 py-2.5 font-mono text-sm text-[#0B2E1B] outline-none focus:border-[#228B45]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#123D26]">
                Command Path
              </label>
              <input
                type="text"
                value={draft.commandPath}
                onChange={(e) => setDraft({ ...draft, commandPath: e.target.value })}
                placeholder="/cmd"
                className="w-full rounded-xl border border-[#228B45]/25 bg-white px-3.5 py-2.5 font-mono text-sm text-[#0B2E1B] outline-none focus:border-[#228B45]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#123D26]">
              Optional Device Token
            </label>
            <input
              type="password"
              value={draft.authToken ?? ''}
              onChange={(e) => setDraft({ ...draft, authToken: e.target.value })}
              placeholder="Leave blank if controller has no bearer auth"
              className="w-full rounded-xl border border-[#228B45]/25 bg-white px-3.5 py-2.5 font-mono text-sm text-[#0B2E1B] outline-none focus:border-[#228B45]"
            />
          </div>

          <div className="rounded-xl bg-[#F4F7F4] p-3.5 text-xs text-[#2C4A38]">
            <p className="font-semibold text-[#123D26]">Expected JSON fields (partial supported)</p>
            <p className="mt-1 font-mono text-[11px] leading-relaxed text-[#3E5C4A]">
              soilMoisture, soilTemperature, soilPh, soilEc, airTemperature, humidity, nitrogen,
              phosphorus, potassium, battery, hopperLevel, tankLevel, flowRate, lat, lng, satellites
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#3E5C4A]">
            <div className="flex items-center gap-2">
              {status === 'connected' ? (
                <Wifi className="h-4 w-4 text-[#228B45]" />
              ) : status === 'connecting' ? (
                <RefreshCw className="h-4 w-4 animate-spin text-[#228B45]" />
              ) : (
                <WifiOff className="h-4 w-4 text-[#6B8575]" />
              )}
              <span className="font-medium capitalize text-[#123D26]">{status}</span>
              {lastUpdated && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    Last packet {new Date(lastUpdated).toLocaleTimeString()}
                  </span>
                </>
              )}
            </div>
          </div>

          {errorMessage && (
            <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
              {errorMessage}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#228B45]/15 pt-4">
            {status !== 'disconnected' && (
              <button
                type="button"
                onClick={onDisconnect}
                className="rounded-xl border border-[#228B45]/25 bg-white px-4 py-2.5 text-sm font-semibold text-[#123D26] transition-colors hover:bg-[#F4F7F4]"
              >
                Disconnect
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2.5 text-sm font-semibold text-[#3E5C4A] transition-colors hover:bg-[#F4F7F4]"
            >
              Close
            </button>
            <button
              type="submit"
              className="btn-agri-primary rounded-xl px-5 py-2.5 text-sm font-semibold whitespace-nowrap"
            >
              {status === 'connected' ? 'Reconnect ESP32' : 'Connect ESP32'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
