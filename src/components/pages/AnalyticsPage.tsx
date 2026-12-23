import React, { useMemo, useRef, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Download, Upload, Trash2 } from 'lucide-react';
import { FieldOperationLog, TelemetryReading } from '../../types/agribot';
import { exportRowsToCsv, parseCsvTelemetry } from '../../lib/esp32';

interface AnalyticsPageProps {
  history: TelemetryReading[];
  operationLogs: FieldOperationLog[];
  onImportReadings: (readings: TelemetryReading[]) => void;
  onClearHistory: () => void;
  onOpenEsp32: () => void;
}

export const AnalyticsPage: React.FC<AnalyticsPageProps> = ({
  history,
  operationLogs,
  onImportReadings,
  onClearHistory,
  onOpenEsp32,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [rangeLimit, setRangeLimit] = useState<'all' | '25' | '100'>('all');
  const [importNotice, setImportNotice] = useState<string | null>(null);

  const visibleHistory = useMemo(() => {
    const sorted = [...history].sort((a, b) => a.timestamp - b.timestamp);
    if (rangeLimit === '25') return sorted.slice(-25);
    if (rangeLimit === '100') return sorted.slice(-100);
    return sorted;
  }, [history, rangeLimit]);

  const chartData = useMemo(
    () =>
      visibleHistory.map((r) => ({
        time: new Date(r.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        soilMoisture: r.soilMoisture,
        soilTemperature: r.soilTemperature,
        airTemperature: r.airTemperature,
        humidity: r.humidity,
        soilPh: r.soilPh,
        nitrogen: r.nitrogen,
        phosphorus: r.phosphorus,
        potassium: r.potassium,
      })),
    [visibleHistory]
  );

  const avg = (values: Array<number | null>): string => {
    const nums = values.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    if (nums.length === 0) return '—';
    return (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseCsvTelemetry(text);
      if (parsed.length === 0) {
        setImportNotice('No valid telemetry rows found in the selected CSV file.');
      } else {
        onImportReadings(parsed);
        setImportNotice(`Imported ${parsed.length} telemetry reading(s) from ${file.name}.`);
      }
    } catch {
      setImportNotice('Unable to read the selected CSV file.');
    }
    e.target.value = '';
  };

  const handleExport = () => {
    exportRowsToCsv(
      'agribot-telemetry-analytics.csv',
      visibleHistory.map((r) => ({
        timestamp: new Date(r.timestamp).toISOString(),
        source: r.source,
        soilMoisture: r.soilMoisture,
        soilTemperature: r.soilTemperature,
        soilPh: r.soilPh,
        soilEc: r.soilEc,
        airTemperature: r.airTemperature,
        humidity: r.humidity,
        nitrogen: r.nitrogen,
        phosphorus: r.phosphorus,
        potassium: r.potassium,
        battery: r.battery,
        hopperLevel: r.hopperLevel,
        tankLevel: r.tankLevel,
        lat: r.lat,
        lng: r.lng,
      }))
    );
  };

  const latest = visibleHistory[visibleHistory.length - 1] ?? null;

  return (
    <div className="space-y-6 page-transition">
      <section className="glass-panel-solid rounded-2xl p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#3E5C4A]">
              <span>Field Telemetry Analytics</span>
              <span className="mx-2" aria-hidden="true">
                ·
              </span>
              <span className="tabular-nums">{history.length} readings</span>
              <span className="mx-2" aria-hidden="true">
                ·
              </span>
              <span className="tabular-nums">{operationLogs.length} field logs</span>
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-[#0B2E1B] sm:text-3xl">
              Analytics
            </h1>
            <p className="mt-1 text-sm text-[#3E5C4A]">
              High-contrast visualizations powered exclusively by live ESP32 packets, manual
              samples, or CSV logs you import.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex rounded-xl bg-[#F4F7F4] p-1">
              {(
                [
                  { id: '25', label: 'Last 25' },
                  { id: '100', label: 'Last 100' },
                  { id: 'all', label: 'All' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRangeLimit(opt.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    rangeLimit === opt.id
                      ? 'bg-[#123D26] text-white'
                      : 'text-[#3E5C4A] hover:text-[#0B2E1B]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#228B45]/25 bg-white px-3.5 py-2 text-xs font-semibold text-[#123D26] hover:bg-[#F4F7F4] whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5 text-[#228B45]" />
              <span>Import CSV</span>
            </button>
            {history.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleExport}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#228B45]/25 bg-white px-3.5 py-2 text-xs font-semibold text-[#123D26] hover:bg-[#F4F7F4] whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5 text-[#228B45]" />
                  <span>Export CSV</span>
                </button>
                <button
                  type="button"
                  onClick={onClearHistory}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#B91C1C]/20 bg-white px-3.5 py-2 text-xs font-semibold text-[#B91C1C] hover:bg-red-50 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear</span>
                </button>
              </>
            )}
          </div>
        </div>

        {importNotice && (
          <p className="mt-4 rounded-xl bg-[#DDF3DF]/70 px-3.5 py-2 text-xs font-medium text-[#123D26]">
            {importNotice}
          </p>
        )}

        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-xl bg-[#F4F7F4] p-4">
            <p className="text-xs font-medium text-[#3E5C4A]">Avg Soil Moisture</p>
            <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#0B2E1B]">
              {avg(visibleHistory.map((r) => r.soilMoisture))}
              {visibleHistory.some((r) => r.soilMoisture != null) ? '%' : ''}
            </p>
          </div>
          <div className="rounded-xl bg-[#F4F7F4] p-4">
            <p className="text-xs font-medium text-[#3E5C4A]">Avg Soil Temp</p>
            <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#0B2E1B]">
              {avg(visibleHistory.map((r) => r.soilTemperature))}
              {visibleHistory.some((r) => r.soilTemperature != null) ? ' °C' : ''}
            </p>
          </div>
          <div className="rounded-xl bg-[#F4F7F4] p-4">
            <p className="text-xs font-medium text-[#3E5C4A]">Avg Soil pH</p>
            <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#0B2E1B]">
              {avg(visibleHistory.map((r) => r.soilPh))}
            </p>
          </div>
          <div className="rounded-xl bg-[#F4F7F4] p-4">
            <p className="text-xs font-medium text-[#3E5C4A]">Avg Humidity</p>
            <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#0B2E1B]">
              {avg(visibleHistory.map((r) => r.humidity))}
              {visibleHistory.some((r) => r.humidity != null) ? '%' : ''}
            </p>
          </div>
        </div>
      </section>

      {chartData.length === 0 ? (
        <section className="glass-panel-solid rounded-2xl p-10 text-center">
          <h2 className="font-display text-xl font-semibold text-[#0B2E1B]">
            No telemetry data recorded yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#3E5C4A]">
            Connect your ESP32 controller, log a soil reading, or import an exported CSV log to plot
            real field trends here.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={onOpenEsp32}
              className="btn-agri-primary rounded-xl px-5 py-2.5 text-sm font-semibold"
            >
              Connect ESP32
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-xl border border-[#228B45]/25 bg-white px-5 py-2.5 text-sm font-semibold text-[#123D26] hover:bg-[#F4F7F4]"
            >
              Import CSV File
            </button>
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <section className="glass-panel-solid rounded-2xl p-6">
            <h2 className="font-display text-lg font-semibold text-[#0B2E1B]">
              Soil Moisture &amp; Soil Temperature
            </h2>
            <p className="mt-0.5 text-xs text-[#3E5C4A]">Time-series readings from active sources</p>
            <div className="mt-4 h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#D1E0D4" />
                  <XAxis dataKey="time" tick={{ fill: '#3E5C4A', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#3E5C4A', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: 'rgba(34,139,69,0.28)',
                      borderRadius: '12px',
                      color: '#0B2E1B',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line
                    type="monotone"
                    dataKey="soilMoisture"
                    name="Soil Moisture (%)"
                    stroke="#228B45"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                    connectNulls
                  />
                  <Line
                    type="monotone"
                    dataKey="soilTemperature"
                    name="Soil Temp (°C)"
                    stroke="#0B2E1B"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    connectNulls
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="glass-panel-solid rounded-2xl p-6">
            <h2 className="font-display text-lg font-semibold text-[#0B2E1B]">
              Latest NPK Nutrient Levels
            </h2>
            <p className="mt-0.5 text-xs text-[#3E5C4A]">
              Measured concentrations (mg/kg) from most recent reading
            </p>
            <div className="mt-4 h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={[
                    { nutrient: 'Nitrogen (N)', value: latest?.nitrogen ?? 0 },
                    { nutrient: 'Phosphorus (P)', value: latest?.phosphorus ?? 0 },
                    { nutrient: 'Potassium (K)', value: latest?.potassium ?? 0 },
                  ]}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#D1E0D4" />
                  <XAxis dataKey="nutrient" tick={{ fill: '#3E5C4A', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#3E5C4A', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: 'rgba(34,139,69,0.28)',
                      borderRadius: '12px',
                      color: '#0B2E1B',
                    }}
                  />
                  <Bar dataKey="value" name="mg/kg" fill="#228B45" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="glass-panel-solid rounded-2xl p-6 xl:col-span-2">
            <h2 className="font-display text-lg font-semibold text-[#0B2E1B]">
              Ambient Temperature &amp; Relative Humidity
            </h2>
            <p className="mt-0.5 text-xs text-[#3E5C4A]">Canopy microclimate trends</p>
            <div className="mt-4 h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#D1E0D4" />
                  <XAxis dataKey="time" tick={{ fill: '#3E5C4A', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#3E5C4A', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: 'rgba(34,139,69,0.28)',
                      borderRadius: '12px',
                      color: '#0B2E1B',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line
                    type="monotone"
                    dataKey="airTemperature"
                    name="Air Temp (°C)"
                    stroke="#123D26"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    connectNulls
                  />
                  <Line
                    type="monotone"
                    dataKey="humidity"
                    name="Humidity (%)"
                    stroke="#55B76A"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                    connectNulls
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
