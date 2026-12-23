import React, { useState } from 'react';
import { Download, Pause, Play, Plus, Square } from 'lucide-react';
import { FieldOperationLog, TelemetryReading } from '../../types/agribot';
import { exportRowsToCsv } from '../../lib/esp32';

interface SprayingPageProps {
  latest: TelemetryReading | null;
  logs: FieldOperationLog[];
  onAddLog: (entry: Omit<FieldOperationLog, 'id' | 'timestamp'>) => void;
  onSendCommand: (action: string, params?: Record<string, string | number | boolean>) => void;
}

export const SprayingPage: React.FC<SprayingPageProps> = ({
  latest,
  logs,
  onAddLog,
  onSendCommand,
}) => {
  const [solutionName, setSolutionName] = useState('Organic Foliar Nutrient');
  const [targetPressureBar, setTargetPressureBar] = useState(2.5);
  const [targetFlowLpm, setTargetFlowLpm] = useState(1.8);
  const [sprayState, setSprayState] = useState<'idle' | 'active' | 'paused'>('idle');
  const [zones, setZones] = useState({ left: true, center: true, right: true });
  const [notes, setNotes] = useState('');

  const sprayLogs = logs.filter((l) => l.type === 'spraying');

  const toggleZone = (zone: keyof typeof zones) => {
    const next = { ...zones, [zone]: !zones[zone] };
    setZones(next);
    onSendCommand('spray_zone', { zone, enabled: next[zone] });
  };

  const handleDispatch = (state: 'idle' | 'active' | 'paused') => {
    setSprayState(state);
    onSendCommand(`spray_${state}`, {
      pressureBar: targetPressureBar,
      flowLpm: targetFlowLpm,
      left: zones.left,
      center: zones.center,
      right: zones.right,
    });
  };

  const handleSaveSession = (e: React.FormEvent) => {
    e.preventDefault();
    const activeZones = Object.entries(zones)
      .filter(([, on]) => on)
      .map(([k]) => k)
      .join(', ');
    onAddLog({
      type: 'spraying',
      label: solutionName.trim() || 'Spray pass',
      notes: notes.trim() || `Zones: ${activeZones || 'none'}`,
      metrics: {
        solution: solutionName,
        pressureBar: targetPressureBar,
        flowLpm: targetFlowLpm,
        activeZones: activeZones || 'none',
        tankPct: latest?.tankLevel ?? null,
      },
    });
    setNotes('');
  };

  const handleExport = () => {
    exportRowsToCsv(
      'agribot-spraying-logs.csv',
      sprayLogs.map((entry) => ({
        timestamp: new Date(entry.timestamp).toISOString(),
        label: entry.label,
        notes: entry.notes,
        ...entry.metrics,
      }))
    );
  };

  return (
    <div className="space-y-6 page-transition">
      <section className="glass-panel rounded-2xl p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#3E5C4A]">
              <span>Precision Spraying Module</span>
              <span className="mx-2" aria-hidden="true">
                ·
              </span>
              <span className="capitalize">Status: {sprayState}</span>
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-[#0B2E1B] sm:text-3xl">
              Crop Spraying
            </h1>
            <p className="mt-1 text-sm text-[#3E5C4A]">
              Manage nozzle boom zones, spray pressure, tank telemetry, and application records.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleDispatch('active')}
              className="btn-agri-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold whitespace-nowrap"
            >
              <Play className="h-4 w-4" />
              <span>Start Spraying</span>
            </button>
            <button
              type="button"
              onClick={() => handleDispatch('paused')}
              className="inline-flex items-center gap-2 rounded-xl border border-[#228B45]/25 bg-white px-4 py-2.5 text-sm font-semibold text-[#123D26] hover:bg-[#F4F7F4] whitespace-nowrap"
            >
              <Pause className="h-4 w-4" />
              <span>Pause</span>
            </button>
            <button
              type="button"
              onClick={() => handleDispatch('idle')}
              className="inline-flex items-center gap-2 rounded-xl border border-[#228B45]/25 bg-white px-4 py-2.5 text-sm font-semibold text-[#123D26] hover:bg-[#F4F7F4] whitespace-nowrap"
            >
              <Square className="h-4 w-4" />
              <span>Stop</span>
            </button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="glass-panel rounded-2xl p-6 lg:col-span-5">
          <h2 className="border-b border-[#228B45]/15 pb-3 font-display text-lg font-semibold text-[#0B2E1B]">
            Boom Zones &amp; Targets
          </h2>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-[#F4F7F4] p-4">
              <p className="text-xs font-medium text-[#3E5C4A]">Tank Level</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#0B2E1B]">
                {latest?.tankLevel != null ? `${latest.tankLevel.toFixed(0)}%` : '—'}
              </p>
            </div>
            <div className="rounded-xl bg-[#F4F7F4] p-4">
              <p className="text-xs font-medium text-[#3E5C4A]">Live Flow Rate</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#0B2E1B]">
                {latest?.flowRate != null ? `${latest.flowRate.toFixed(2)} L/m` : '—'}
              </p>
            </div>
          </div>

          <div className="mt-5">
            <p className="mb-2 text-xs font-semibold text-[#123D26]">Active Nozzle Zones</p>
            <div className="grid grid-cols-3 gap-2">
              {(['left', 'center', 'right'] as const).map((zone) => {
                const enabled = zones[zone];
                return (
                  <button
                    key={zone}
                    type="button"
                    onClick={() => toggleZone(zone)}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-semibold capitalize transition-colors ${
                      enabled
                        ? 'border-[#228B45] bg-[#228B45] text-white'
                        : 'border-[#228B45]/20 bg-white text-[#3E5C4A] hover:bg-[#F4F7F4]'
                    }`}
                  >
                    {zone}
                  </button>
                );
              })}
            </div>
          </div>

          <form onSubmit={handleSaveSession} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#123D26]">
                Mix / Solution Name
              </label>
              <input
                type="text"
                value={solutionName}
                onChange={(e) => setSolutionName(e.target.value)}
                className="w-full rounded-xl border border-[#228B45]/25 bg-white px-3.5 py-2.5 text-sm text-[#0B2E1B] outline-none focus:border-[#228B45]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#123D26]">
                  Pressure (bar)
                </label>
                <input
                  type="number"
                  min={0.5}
                  max={8}
                  step={0.1}
                  value={targetPressureBar}
                  onChange={(e) => setTargetPressureBar(Number(e.target.value) || 2.5)}
                  className="w-full rounded-xl border border-[#228B45]/25 bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#0B2E1B] outline-none focus:border-[#228B45]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#123D26]">
                  Target Flow (L/m)
                </label>
                <input
                  type="number"
                  min={0.2}
                  max={10}
                  step={0.1}
                  value={targetFlowLpm}
                  onChange={(e) => setTargetFlowLpm(Number(e.target.value) || 1.8)}
                  className="w-full rounded-xl border border-[#228B45]/25 bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#0B2E1B] outline-none focus:border-[#228B45]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#123D26]">Notes</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Wind conditions, target block, or dilution ratio..."
                className="w-full rounded-xl border border-[#228B45]/25 bg-white px-3.5 py-2 text-sm text-[#0B2E1B] outline-none focus:border-[#228B45]"
              />
            </div>

            <button
              type="submit"
              className="btn-agri-primary inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
            >
              <Plus className="h-4 w-4" />
              <span>Record Spray Application</span>
            </button>
          </form>
        </section>

        <section className="glass-panel rounded-2xl p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#228B45]/15 pb-3">
            <h2 className="font-display text-lg font-semibold text-[#0B2E1B]">
              Spray Application History
            </h2>
            {sprayLogs.length > 0 && (
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#228B45] hover:text-[#123D26]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download CSV</span>
              </button>
            )}
          </div>

          {sprayLogs.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#3E5C4A]">
              No spray passes logged yet. Record a session to track tank usage and zone coverage.
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#228B45]/15 text-xs font-semibold text-[#3E5C4A]">
                    <th className="py-2.5 pr-4">Application</th>
                    <th className="py-2.5 pr-4">Zones</th>
                    <th className="py-2.5 pr-4 text-right">Target Flow</th>
                    <th className="py-2.5 text-right">Recorded</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#228B45]/10">
                  {sprayLogs.map((entry) => (
                    <tr key={entry.id} className="hover:bg-[#DDF3DF]/30">
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-[#0B2E1B]">{entry.label}</p>
                        <p className="text-xs text-[#3E5C4A]">{entry.notes}</p>
                      </td>
                      <td className="py-3 pr-4 text-xs capitalize text-[#123D26]">
                        {entry.metrics.activeZones ?? '—'}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono text-xs tabular-nums text-[#0B2E1B]">
                        {entry.metrics.flowLpm ?? '—'} L/m
                      </td>
                      <td className="py-3 text-right text-xs tabular-nums text-[#3E5C4A]">
                        {new Date(entry.timestamp).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
