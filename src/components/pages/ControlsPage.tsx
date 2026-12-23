import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  OctagonX,
  Square,
  Power,
  Lightbulb,
  Sprout,
  Droplets,
  Wifi,
} from 'lucide-react';
import {
  CommandLogEntry,
  ConnectionStatus,
  OperatingMode,
  TelemetryReading,
} from '../../types/agribot';

interface ControlsPageProps {
  esp32Status: ConnectionStatus;
  operatingMode: OperatingMode;
  onChangeMode: (mode: OperatingMode) => void;
  latest: TelemetryReading | null;
  commandLog: CommandLogEntry[];
  onSendCommand: (action: string, params?: Record<string, string | number | boolean>) => void;
  onClearLog: () => void;
  onOpenEsp32: () => void;
}

export const ControlsPage: React.FC<ControlsPageProps> = ({
  esp32Status,
  operatingMode,
  onChangeMode,
  latest,
  commandLog,
  onSendCommand,
  onClearLog,
  onOpenEsp32,
}) => {
  const [speedPct, setSpeedPct] = useState(45);
  const [activeDirection, setActiveDirection] = useState<string>('stop');
  const [actuators, setActuators] = useState({
    headlights: false,
    seedDispenser: false,
    sprayPump: false,
    auxRelay: false,
  });

  const dispatchMove = (dir: string) => {
    setActiveDirection(dir);
    onSendCommand(dir, { speed: dir === 'stop' ? 0 : speedPct, mode: operatingMode });
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.repeat) return;

      switch (e.key.toLowerCase()) {
        case 'w':
        case 'arrowup':
          e.preventDefault();
          dispatchMove('forward');
          break;
        case 's':
        case 'arrowdown':
          e.preventDefault();
          dispatchMove('backward');
          break;
        case 'a':
        case 'arrowleft':
          e.preventDefault();
          dispatchMove('left');
          break;
        case 'd':
        case 'arrowright':
          e.preventDefault();
          dispatchMove('right');
          break;
        case ' ':
          e.preventDefault();
          dispatchMove('stop');
          break;
        default:
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const toggleActuator = (key: keyof typeof actuators, label: string) => {
    const next = !actuators[key];
    setActuators((prev) => ({ ...prev, [key]: next }));
    onSendCommand('actuator', { name: key, state: next ? 'on' : 'off', label });
  };

  const handleEmergencyStop = () => {
    setActiveDirection('stop');
    setActuators({ headlights: false, seedDispenser: false, sprayPump: false, auxRelay: false });
    onChangeMode('Standby');
    onSendCommand('emergency_stop', { speed: 0 });
  };

  return (
    <div className="space-y-6 page-transition">
      <div className="glass-panel rounded-2xl p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#3E5C4A]">
              <span>AgriBot Drive &amp; Actuators</span>
              <span className="mx-2" aria-hidden="true">
                ·
              </span>
              <span className="capitalize">{esp32Status}</span>
              <span className="mx-2" aria-hidden="true">
                ·
              </span>
              <span>{operatingMode} Mode</span>
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-[#0B2E1B] sm:text-3xl">
              Robot Control Panel
            </h1>
            <p className="mt-1 text-sm text-[#3E5C4A]">
              Operate chassis movement with on-screen controls or WASD / arrow keys. Press Space to
              stop.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenEsp32}
              className="inline-flex items-center gap-2 rounded-xl border border-[#228B45]/25 bg-white px-4 py-2.5 text-sm font-semibold text-[#123D26] hover:bg-[#F4F7F4] whitespace-nowrap"
            >
              <Wifi className="h-4 w-4 text-[#228B45]" />
              <span>{esp32Status === 'connected' ? 'ESP32 Connected' : 'Connect ESP32'}</span>
            </button>
            <button
              type="button"
              onClick={handleEmergencyStop}
              className="inline-flex items-center gap-2 rounded-xl bg-[#B91C1C] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#991B1B] whitespace-nowrap"
            >
              <OctagonX className="h-4 w-4" />
              <span>Emergency Stop</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Directional Drive Pad */}
        <section className="glass-panel rounded-2xl p-6 sm:p-7 xl:col-span-5">
          <div className="flex items-center justify-between border-b border-[#228B45]/15 pb-3">
            <h2 className="font-display text-lg font-semibold text-[#0B2E1B]">Directional Drive</h2>
            <span className="font-mono text-xs font-medium capitalize text-[#3E5C4A]">
              State: {activeDirection}
            </span>
          </div>

          <div className="mx-auto mt-6 grid max-w-[260px] grid-cols-3 gap-3">
            <div />
            <button
              type="button"
              onClick={() => dispatchMove('forward')}
              className={`flex h-16 items-center justify-center rounded-2xl border transition-all ${
                activeDirection === 'forward'
                  ? 'btn-agri-primary border-transparent'
                  : 'border-[#228B45]/20 bg-white/90 text-[#0B2E1B] hover:bg-[#DDF3DF]/70'
              }`}
              aria-label="Drive forward"
            >
              <ArrowUp className="h-6 w-6" />
            </button>
            <div />

            <button
              type="button"
              onClick={() => dispatchMove('left')}
              className={`flex h-16 items-center justify-center rounded-2xl border transition-all ${
                activeDirection === 'left'
                  ? 'btn-agri-primary border-transparent'
                  : 'border-[#228B45]/20 bg-white/90 text-[#0B2E1B] hover:bg-[#DDF3DF]/70'
              }`}
              aria-label="Turn left"
            >
              <ArrowLeft className="h-6 w-6" />
            </button>

            <button
              type="button"
              onClick={() => dispatchMove('stop')}
              className={`flex h-16 items-center justify-center rounded-2xl border font-semibold transition-all ${
                activeDirection === 'stop'
                  ? 'border-[#123D26] bg-[#123D26] text-white'
                  : 'border-[#228B45]/25 bg-[#F4F7F4] text-[#123D26] hover:bg-[#DDF3DF]'
              }`}
              aria-label="Stop robot"
            >
              <Square className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => dispatchMove('right')}
              className={`flex h-16 items-center justify-center rounded-2xl border transition-all ${
                activeDirection === 'right'
                  ? 'btn-agri-primary border-transparent'
                  : 'border-[#228B45]/20 bg-white/90 text-[#0B2E1B] hover:bg-[#DDF3DF]/70'
              }`}
              aria-label="Turn right"
            >
              <ArrowRight className="h-6 w-6" />
            </button>

            <div />
            <button
              type="button"
              onClick={() => dispatchMove('backward')}
              className={`flex h-16 items-center justify-center rounded-2xl border transition-all ${
                activeDirection === 'backward'
                  ? 'btn-agri-primary border-transparent'
                  : 'border-[#228B45]/20 bg-white/90 text-[#0B2E1B] hover:bg-[#DDF3DF]/70'
              }`}
              aria-label="Drive backward"
            >
              <ArrowDown className="h-6 w-6" />
            </button>
            <div />
          </div>

          <div className="mt-7 space-y-4 border-t border-[#228B45]/15 pt-5">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-[#123D26]">
                <span>Throttle Limit</span>
                <span className="font-mono tabular-nums">{speedPct}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                step={5}
                value={speedPct}
                onChange={(e) => setSpeedPct(Number(e.target.value))}
                className="w-full accent-[#228B45]"
              />
            </div>

            <div>
              <p className="mb-1.5 text-xs font-semibold text-[#123D26]">Operating Mode</p>
              <div className="flex gap-1 rounded-xl bg-[#F4F7F4] p-1">
                {(['Manual', 'Assist', 'Standby'] as OperatingMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      onChangeMode(mode);
                      onSendCommand('mode', { mode });
                    }}
                    className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                      operatingMode === mode
                        ? 'bg-[#123D26] text-white'
                        : 'text-[#3E5C4A] hover:text-[#0B2E1B]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Actuators & Live Readouts */}
        <section className="glass-panel rounded-2xl p-6 sm:p-7 xl:col-span-7">
          <h2 className="border-b border-[#228B45]/15 pb-3 font-display text-lg font-semibold text-[#0B2E1B]">
            Actuator Relays &amp; Chassis Status
          </h2>

          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl bg-[#F4F7F4]/90 p-3.5">
              <p className="text-[11px] font-medium text-[#3E5C4A]">Battery</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#0B2E1B]">
                {latest?.battery != null ? `${latest.battery.toFixed(0)}%` : '—'}
              </p>
            </div>
            <div className="rounded-xl bg-[#F4F7F4]/90 p-3.5">
              <p className="text-[11px] font-medium text-[#3E5C4A]">Speed</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#0B2E1B]">
                {latest?.speed != null ? `${latest.speed.toFixed(2)} m/s` : '—'}
              </p>
            </div>
            <div className="rounded-xl bg-[#F4F7F4]/90 p-3.5">
              <p className="text-[11px] font-medium text-[#3E5C4A]">Heading</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#0B2E1B]">
                {latest?.heading != null ? `${latest.heading.toFixed(0)}°` : '—'}
              </p>
            </div>
            <div className="rounded-xl bg-[#F4F7F4]/90 p-3.5">
              <p className="text-[11px] font-medium text-[#3E5C4A]">Satellites</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#0B2E1B]">
                {latest?.satellites != null ? latest.satellites.toFixed(0) : '—'}
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              { key: 'headlights' as const, label: 'Field Headlights', icon: Lightbulb },
              { key: 'seedDispenser' as const, label: 'Seed Dispenser Relay', icon: Sprout },
              { key: 'sprayPump' as const, label: 'Spray Pump Relay', icon: Droplets },
              { key: 'auxRelay' as const, label: 'Auxiliary Power Output', icon: Power },
            ].map(({ key, label, icon: Icon }) => {
              const enabled = actuators[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleActuator(key, label)}
                  className={`flex items-center justify-between rounded-xl border px-4 py-3.5 text-left transition-all ${
                    enabled
                      ? 'border-[#228B45] bg-[#DDF3DF]/85 text-[#0B2E1B]'
                      : 'border-[#228B45]/18 bg-white/85 text-[#123D26] hover:bg-[#F4F7F4]'
                  }`}
                >
                  <span className="flex items-center gap-3 text-sm font-semibold">
                    <Icon className={`h-4 w-4 ${enabled ? 'text-[#228B45]' : 'text-[#3E5C4A]'}`} />
                    <span>{label}</span>
                  </span>
                  <span className="font-mono text-xs font-semibold">
                    {enabled ? 'ON' : 'OFF'}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-6 border-t border-[#228B45]/15 pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#0B2E1B]">Command Dispatch Log</h3>
              {commandLog.length > 0 && (
                <button
                  type="button"
                  onClick={onClearLog}
                  className="text-xs font-medium text-[#3E5C4A] hover:text-[#0B2E1B]"
                >
                  Clear log
                </button>
              )}
            </div>
            {commandLog.length === 0 ? (
              <p className="mt-3 text-xs text-[#3E5C4A]">
                Commands sent from the drive pad or actuator switches will appear here with actual
                ESP32 delivery results.
              </p>
            ) : (
              <div className="mt-3 max-h-52 overflow-y-auto divide-y divide-[#228B45]/10">
                {commandLog.slice(0, 20).map((entry) => (
                  <div
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-mono font-semibold text-[#0B2E1B]">{entry.command}</span>
                      {entry.payload && (
                        <span className="ml-2 font-mono text-[#3E5C4A]">{entry.payload}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[#3E5C4A] tabular-nums">
                      <span
                        className={
                          entry.status === 'sent'
                            ? 'font-semibold text-[#228B45]'
                            : entry.status === 'failed'
                            ? 'font-semibold text-[#B91C1C]'
                            : 'font-medium text-[#55705F]'
                        }
                      >
                        {entry.status === 'sent'
                          ? 'Delivered'
                          : entry.status === 'failed'
                          ? 'Failed'
                          : 'Queued (offline)'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{new Date(entry.timestamp).toLocaleTimeString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
