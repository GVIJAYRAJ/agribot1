import React, { useState } from 'react';
import { Download, Pause, Play, Plus, Square } from 'lucide-react';
import { FieldOperationLog, TelemetryReading } from '../../types/agribot';
import { exportRowsToCsv } from '../../lib/esp32';

interface SowingPageProps {
  latest: TelemetryReading | null;
  logs: FieldOperationLog[];
  onAddLog: (entry: Omit<FieldOperationLog, 'id' | 'timestamp'>) => void;
  onSendCommand: (action: string, params?: Record<string, string | number | boolean>) => void;
}

export const SowingPage: React.FC<SowingPageProps> = ({
  latest,
  logs,
  onAddLog,
  onSendCommand,
}) => {
  const [cropType, setCropType] = useState('Maize');
  const [rowSpacingCm, setRowSpacingCm] = useState(45);
  const [seedDepthCm, setSeedDepthCm] = useState(4);
  const [targetRate, setTargetRate] = useState(18);
  const [sowingState, setSowingState] = useState<'idle' | 'active' | 'paused'>('idle');
  const [notes, setNotes] = useState('');

  const sowingLogs = logs.filter((l) => l.type === 'sowing');

  const handleDispatch = (state: 'idle' | 'active' | 'paused') => {
    setSowingState(state);
    onSendCommand(`sow_${state}`, {
      crop: cropType,
      rowSpacingCm,
      seedDepthCm,
      rateKgHa: targetRate,
    });
  };

  const handleSaveSession = (e: React.FormEvent) => {
    e.preventDefault();
    onAddLog({
      type: 'sowing',
      label: `${cropType} sowing pass`,
      notes: notes.trim() || `Configured at ${rowSpacingCm} cm spacing, ${seedDepthCm} cm depth`,
      metrics: {
        crop: cropType,
        rowSpacingCm,
        seedDepthCm,
        targetRateKgHa: targetRate,
        hopperPct: latest?.hopperLevel ?? null,
      },
    });
    setNotes('');
  };

  const handleExport = () => {
    exportRowsToCsv(
      'agribot-sowing-logs.csv',
      sowingLogs.map((entry) => ({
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
              <span>Precision Seeding Module</span>
              <span className="mx-2" aria-hidden="true">
                ·
              </span>
              <span className="capitalize">Status: {sowingState}</span>
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-[#0B2E1B] sm:text-3xl">
              Seed Sowing
            </h1>
            <p className="mt-1 text-sm text-[#3E5C4A]">
              Configure furrow spacing, planting depth, and dispensing rate directly from your
              field rows.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleDispatch('active')}
              className="btn-agri-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold whitespace-nowrap"
            >
              <Play className="h-4 w-4" />
              <span>Start Sowing</span>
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
            Sowing Calibration
          </h2>

          <form onSubmit={handleSaveSession} className="mt-5 space-y-4">
            <div className="rounded-xl bg-[#F4F7F4] p-4">
              <p className="text-xs font-medium text-[#3E5C4A]">Live Seed Hopper Level</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#0B2E1B]">
                {latest?.hopperLevel != null ? `${latest.hopperLevel.toFixed(0)}%` : '—'}
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#123D26]">
                Crop Variety
              </label>
              <input
                type="text"
                value={cropType}
                onChange={(e) => setCropType(e.target.value)}
                className="w-full rounded-xl border border-[#228B45]/25 bg-white px-3.5 py-2.5 text-sm text-[#0B2E1B] outline-none focus:border-[#228B45]"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#123D26]">
                  Row (cm)
                </label>
                <input
                  type="number"
                  min={10}
                  max={200}
                  value={rowSpacingCm}
                  onChange={(e) => setRowSpacingCm(Number(e.target.value) || 45)}
                  className="w-full rounded-xl border border-[#228B45]/25 bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#0B2E1B] outline-none focus:border-[#228B45]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#123D26]">
                  Depth (cm)
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  step={0.5}
                  value={seedDepthCm}
                  onChange={(e) => setSeedDepthCm(Number(e.target.value) || 4)}
                  className="w-full rounded-xl border border-[#228B45]/25 bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#0B2E1B] outline-none focus:border-[#228B45]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#123D26]">
                  Rate (kg/ha)
                </label>
                <input
                  type="number"
                  min={1}
                  max={150}
                  value={targetRate}
                  onChange={(e) => setTargetRate(Number(e.target.value) || 18)}
                  className="w-full rounded-xl border border-[#228B45]/25 bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#0B2E1B] outline-none focus:border-[#228B45]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#123D26]">
                Field Row Notes
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Plot identifier, soil condition, or operator remarks..."
                className="w-full rounded-xl border border-[#228B45]/25 bg-white px-3.5 py-2 text-sm text-[#0B2E1B] outline-none focus:border-[#228B45]"
              />
            </div>

            <button
              type="submit"
              className="btn-agri-primary inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
            >
              <Plus className="h-4 w-4" />
              <span>Record Sowing Session</span>
            </button>
          </form>
        </section>

        <section className="glass-panel rounded-2xl p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#228B45]/15 pb-3">
            <h2 className="font-display text-lg font-semibold text-[#0B2E1B]">
              Sowing Session History
            </h2>
            {sowingLogs.length > 0 && (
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

          {sowingLogs.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#3E5C4A]">
              No sowing sessions logged yet. Save your first calibration pass on the left to build a
              field planting record.
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#228B45]/15 text-xs font-semibold text-[#3E5C4A]">
                    <th className="py-2.5 pr-4">Session</th>
                    <th className="py-2.5 pr-4">Spacing / Depth</th>
                    <th className="py-2.5 pr-4 text-right">Rate</th>
                    <th className="py-2.5 text-right">Recorded</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#228B45]/10">
                  {sowingLogs.map((entry) => (
                    <tr key={entry.id} className="hover:bg-[#DDF3DF]/30">
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-[#0B2E1B]">{entry.label}</p>
                        <p className="text-xs text-[#3E5C4A]">{entry.notes}</p>
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs tabular-nums text-[#123D26]">
                        {entry.metrics.rowSpacingCm ?? '—'} cm / {entry.metrics.seedDepthCm ?? '—'}{' '}
                        cm
                      </td>
                      <td className="py-3 pr-4 text-right font-mono text-xs tabular-nums text-[#0B2E1B]">
                        {entry.metrics.targetRateKgHa ?? '—'} kg/ha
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
