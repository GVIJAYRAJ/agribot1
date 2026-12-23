import React, { useState } from 'react';
import { Plus, Save, Download } from 'lucide-react';
import { SoilThresholds, TelemetryReading } from '../../types/agribot';
import { exportRowsToCsv } from '../../lib/esp32';

interface SoilMonitoringPageProps {
  latest: TelemetryReading | null;
  history: TelemetryReading[];
  thresholds: SoilThresholds;
  onUpdateThresholds: (next: SoilThresholds) => void;
  onLogManualReading: (reading: TelemetryReading) => void;
}

function evaluateRange(val: number | null | undefined, min: number, max: number): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return 'No reading';
  if (val < min) return 'Below target';
  if (val > max) return 'Above target';
  return 'In range';
}

export const SoilMonitoringPage: React.FC<SoilMonitoringPageProps> = ({
  latest,
  history,
  thresholds,
  onUpdateThresholds,
  onLogManualReading,
}) => {
  const [thresholdDraft, setThresholdDraft] = useState<SoilThresholds>(thresholds);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const [moisture, setMoisture] = useState('');
  const [temp, setTemp] = useState('');
  const [ph, setPh] = useState('');
  const [ec, setEc] = useState('');
  const [nitrogen, setNitrogen] = useState('');
  const [phosphorus, setPhosphorus] = useState('');
  const [potassium, setPotassium] = useState('');

  const handleSaveThresholds = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateThresholds(thresholdDraft);
    setSavedNotice('Thresholds saved');
    window.setTimeout(() => setSavedNotice(null), 2500);
  };

  const toOptionalNum = (s: string) => {
    if (s.trim() === '') return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  };

  const handleLogReading = (e: React.FormEvent) => {
    e.preventDefault();
    const entry: TelemetryReading = {
      timestamp: Date.now(),
      soilMoisture: toOptionalNum(moisture),
      soilTemperature: toOptionalNum(temp),
      soilPh: toOptionalNum(ph),
      soilEc: toOptionalNum(ec),
      airTemperature: latest?.airTemperature ?? null,
      humidity: latest?.humidity ?? null,
      nitrogen: toOptionalNum(nitrogen),
      phosphorus: toOptionalNum(phosphorus),
      potassium: toOptionalNum(potassium),
      battery: latest?.battery ?? null,
      hopperLevel: latest?.hopperLevel ?? null,
      tankLevel: latest?.tankLevel ?? null,
      flowRate: latest?.flowRate ?? null,
      speed: latest?.speed ?? null,
      heading: latest?.heading ?? null,
      lat: latest?.lat ?? null,
      lng: latest?.lng ?? null,
      satellites: latest?.satellites ?? null,
      source: 'manual',
    };
    const hasAnyValue = [
      entry.soilMoisture,
      entry.soilTemperature,
      entry.soilPh,
      entry.soilEc,
      entry.nitrogen,
      entry.phosphorus,
      entry.potassium,
    ].some((v) => v !== null);
    if (!hasAnyValue) return;

    onLogManualReading(entry);
    setMoisture('');
    setTemp('');
    setPh('');
    setEc('');
    setNitrogen('');
    setPhosphorus('');
    setPotassium('');
  };

  const cards = [
    {
      label: 'Soil Moisture',
      value: latest?.soilMoisture != null ? `${latest.soilMoisture.toFixed(1)}%` : '—',
      status: evaluateRange(latest?.soilMoisture, thresholds.moistureMin, thresholds.moistureMax),
      target: `${thresholds.moistureMin}–${thresholds.moistureMax}%`,
    },
    {
      label: 'Soil pH',
      value: latest?.soilPh != null ? latest.soilPh.toFixed(2) : '—',
      status: evaluateRange(latest?.soilPh, thresholds.phMin, thresholds.phMax),
      target: `${thresholds.phMin.toFixed(1)}–${thresholds.phMax.toFixed(1)}`,
    },
    {
      label: 'Soil Temperature',
      value: latest?.soilTemperature != null ? `${latest.soilTemperature.toFixed(1)} °C` : '—',
      status: evaluateRange(latest?.soilTemperature, thresholds.tempMin, thresholds.tempMax),
      target: `${thresholds.tempMin}–${thresholds.tempMax} °C`,
    },
    {
      label: 'Conductivity (EC)',
      value: latest?.soilEc != null ? `${latest.soilEc.toFixed(2)} mS/cm` : '—',
      status: evaluateRange(latest?.soilEc, 0, thresholds.ecMax),
      target: `≤ ${thresholds.ecMax} mS/cm`,
    },
    {
      label: 'Nitrogen (N)',
      value: latest?.nitrogen != null ? `${latest.nitrogen.toFixed(0)} mg/kg` : '—',
      status: latest?.nitrogen != null ? 'Measured' : 'No reading',
      target: 'Macronutrient',
    },
    {
      label: 'Phosphorus (P)',
      value: latest?.phosphorus != null ? `${latest.phosphorus.toFixed(0)} mg/kg` : '—',
      status: latest?.phosphorus != null ? 'Measured' : 'No reading',
      target: 'Macronutrient',
    },
    {
      label: 'Potassium (K)',
      value: latest?.potassium != null ? `${latest.potassium.toFixed(0)} mg/kg` : '—',
      status: latest?.potassium != null ? 'Measured' : 'No reading',
      target: 'Macronutrient',
    },
  ];

  const handleExport = () => {
    exportRowsToCsv(
      'agribot-soil-readings.csv',
      history.map((r) => ({
        timestamp: new Date(r.timestamp).toISOString(),
        source: r.source,
        soilMoisture: r.soilMoisture,
        soilTemperature: r.soilTemperature,
        soilPh: r.soilPh,
        soilEc: r.soilEc,
        nitrogen: r.nitrogen,
        phosphorus: r.phosphorus,
        potassium: r.potassium,
      }))
    );
  };

  return (
    <div className="space-y-6 page-transition">
      <section className="glass-panel rounded-2xl p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#3E5C4A]">Root-Zone Agronomy</p>
            <h1 className="mt-1 font-display text-2xl font-bold text-[#0B2E1B] sm:text-3xl">
              Soil Monitoring
            </h1>
            <p className="mt-1 text-sm text-[#3E5C4A]">
              Track moisture, acidity, temperature, conductivity, and NPK nutrient readings from
              your ESP32 soil probe or manual field samples.
            </p>
          </div>
          {history.length > 0 && (
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-2 rounded-xl border border-[#228B45]/25 bg-white px-4 py-2.5 text-sm font-semibold text-[#123D26] hover:bg-[#F4F7F4] whitespace-nowrap"
            >
              <Download className="h-4 w-4 text-[#228B45]" />
              <span>Export CSV</span>
            </button>
          )}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          {cards.map((card) => (
            <div key={card.label} className="rounded-xl bg-[#F4F7F4]/92 p-4">
              <p className="text-xs font-medium text-[#3E5C4A]">{card.label}</p>
              <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-[#0B2E1B]">
                {card.value}
              </p>
              <p className="mt-1 text-[11px] text-[#3E5C4A]">
                <span
                  className={
                    card.status === 'In range' || card.status === 'Measured'
                      ? 'font-semibold text-[#228B45]'
                      : card.status === 'No reading'
                      ? 'text-[#6B8575]'
                      : 'font-semibold text-amber-700'
                  }
                >
                  {card.status}
                </span>
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span className="tabular-nums">{card.target}</span>
              </p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="glass-panel rounded-2xl p-6 lg:col-span-7">
          <h2 className="border-b border-[#228B45]/15 pb-3 font-display text-lg font-semibold text-[#0B2E1B]">
            Log Manual Soil Sample
          </h2>
          <p className="mt-1 text-xs text-[#3E5C4A]">
            Record readings from handheld meters. Saved entries update both your soil summary and
            Analytics charts immediately.
          </p>

          <form onSubmit={handleLogReading} className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {[
              { label: 'Moisture (%)', value: moisture, set: setMoisture, step: '0.1', ph: 'e.g. 42' },
              { label: 'Temp (°C)', value: temp, set: setTemp, step: '0.1', ph: 'e.g. 22.5' },
              { label: 'Soil pH', value: ph, set: setPh, step: '0.01', ph: 'e.g. 6.5' },
              { label: 'EC (mS/cm)', value: ec, set: setEc, step: '0.01', ph: 'e.g. 1.2' },
              { label: 'Nitrogen (mg/kg)', value: nitrogen, set: setNitrogen, step: '1', ph: 'N' },
              { label: 'Phosphorus (mg/kg)', value: phosphorus, set: setPhosphorus, step: '1', ph: 'P' },
              { label: 'Potassium (mg/kg)', value: potassium, set: setPotassium, step: '1', ph: 'K' },
            ].map((field) => (
              <div key={field.label}>
                <label className="mb-1 block text-xs font-semibold text-[#123D26]">
                  {field.label}
                </label>
                <input
                  type="number"
                  step={field.step}
                  value={field.value}
                  onChange={(e) => field.set(e.target.value)}
                  placeholder={field.ph}
                  className="w-full rounded-xl border border-[#228B45]/25 bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#0B2E1B] outline-none focus:border-[#228B45]"
                />
              </div>
            ))}
            <div className="col-span-2 flex items-end sm:col-span-2">
              <button
                type="submit"
                className="btn-agri-primary inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
              >
                <Plus className="h-4 w-4" />
                <span>Add Sample Reading</span>
              </button>
            </div>
          </form>
        </section>

        <section className="glass-panel rounded-2xl p-6 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#228B45]/15 pb-3">
            <h2 className="font-display text-lg font-semibold text-[#0B2E1B]">
              Target Thresholds
            </h2>
            {savedNotice && (
              <span className="text-xs font-semibold text-[#228B45]">{savedNotice}</span>
            )}
          </div>

          <form onSubmit={handleSaveThresholds} className="mt-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#123D26]">
                  Moisture Min (%)
                </label>
                <input
                  type="number"
                  value={thresholdDraft.moistureMin}
                  onChange={(e) =>
                    setThresholdDraft({ ...thresholdDraft, moistureMin: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-[#228B45]/25 bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#0B2E1B] outline-none focus:border-[#228B45]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#123D26]">
                  Moisture Max (%)
                </label>
                <input
                  type="number"
                  value={thresholdDraft.moistureMax}
                  onChange={(e) =>
                    setThresholdDraft({ ...thresholdDraft, moistureMax: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-[#228B45]/25 bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#0B2E1B] outline-none focus:border-[#228B45]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#123D26]">pH Min</label>
                <input
                  type="number"
                  step="0.1"
                  value={thresholdDraft.phMin}
                  onChange={(e) =>
                    setThresholdDraft({ ...thresholdDraft, phMin: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-[#228B45]/25 bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#0B2E1B] outline-none focus:border-[#228B45]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#123D26]">pH Max</label>
                <input
                  type="number"
                  step="0.1"
                  value={thresholdDraft.phMax}
                  onChange={(e) =>
                    setThresholdDraft({ ...thresholdDraft, phMax: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-[#228B45]/25 bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#0B2E1B] outline-none focus:border-[#228B45]"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#123D26]">Temp Min</label>
                <input
                  type="number"
                  value={thresholdDraft.tempMin}
                  onChange={(e) =>
                    setThresholdDraft({ ...thresholdDraft, tempMin: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-[#228B45]/25 bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#0B2E1B] outline-none focus:border-[#228B45]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#123D26]">Temp Max</label>
                <input
                  type="number"
                  value={thresholdDraft.tempMax}
                  onChange={(e) =>
                    setThresholdDraft({ ...thresholdDraft, tempMax: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-[#228B45]/25 bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#0B2E1B] outline-none focus:border-[#228B45]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#123D26]">EC Max</label>
                <input
                  type="number"
                  step="0.1"
                  value={thresholdDraft.ecMax}
                  onChange={(e) =>
                    setThresholdDraft({ ...thresholdDraft, ecMax: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-[#228B45]/25 bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#0B2E1B] outline-none focus:border-[#228B45]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn-agri-primary inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
            >
              <Save className="h-4 w-4" />
              <span>Save Target Ranges</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
