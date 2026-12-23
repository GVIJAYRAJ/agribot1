import React from 'react';
import {
  ArrowRight,
  Droplets,
  FlaskConical,
  Gamepad2,
  MapPin,
  Mail,
  BarChart3,
  Sprout,
  Wifi,
} from 'lucide-react';
import { ConnectionStatus, OperatingMode, PageId, TelemetryReading } from '../../types/agribot';
import { HERO_FARMLAND_URL } from '../../config/backgrounds';

interface OverviewPageProps {
  latest: TelemetryReading | null;
  esp32Status: ConnectionStatus;
  operatingMode: OperatingMode;
  gpsActive: boolean;
  geofenceStatus: string;
  historyCount: number;
  onNavigate: (page: PageId) => void;
  onOpenEsp32: () => void;
}

function fmt(val: number | null | undefined, suffix = '', digits = 1): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return '—';
  return `${val.toFixed(digits)}${suffix}`;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({
  latest,
  esp32Status,
  operatingMode,
  gpsActive,
  geofenceStatus,
  historyCount,
  onNavigate,
  onOpenEsp32,
}) => {
  const sensorCards = [
    { label: 'Soil Moisture', value: fmt(latest?.soilMoisture, '%', 1), target: 'ESP32 probe' },
    { label: 'Soil Temperature', value: fmt(latest?.soilTemperature, ' °C', 1), target: 'Root zone' },
    { label: 'Soil pH', value: fmt(latest?.soilPh, '', 2), target: 'Acidity index' },
    { label: 'Air Temperature', value: fmt(latest?.airTemperature, ' °C', 1), target: 'Canopy sensor' },
    { label: 'Relative Humidity', value: fmt(latest?.humidity, '%', 0), target: 'Ambient air' },
    { label: 'Battery Level', value: fmt(latest?.battery, '%', 0), target: 'Chassis pack' },
    { label: 'Seed Hopper', value: fmt(latest?.hopperLevel, '%', 0), target: 'Sowing module' },
    { label: 'Spray Tank', value: fmt(latest?.tankLevel, '%', 0), target: 'Spraying module' },
  ];

  const robotStateLabel =
    esp32Status === 'connected'
      ? 'Robot Online'
      : esp32Status === 'connecting'
      ? 'Robot Connecting'
      : esp32Status === 'error'
      ? 'Robot Offline (Error)'
      : 'Robot Standby';

  const gpsLabel =
    latest?.lat !== null && latest?.lng !== null && latest?.lat !== undefined
      ? `GPS Fix (${latest.lat.toFixed(4)}, ${latest.lng.toFixed(4)})`
      : gpsActive
      ? 'Device GPS Active'
      : 'GPS Standby';

  const modules: Array<{
    id: PageId;
    title: string;
    description: string;
    meta: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'controls',
      title: 'Robot Controls',
      description: 'Directional drive pad, speed limit, operating mode, and actuator relays.',
      meta: `${operatingMode} mode`,
      icon: Gamepad2,
    },
    {
      id: 'sowing',
      title: 'Seed Sowing',
      description: 'Row spacing, depth settings, hopper telemetry, and sowing session logs.',
      meta: latest?.hopperLevel != null ? `Hopper ${latest.hopperLevel.toFixed(0)}%` : 'Awaiting sensor',
      icon: Sprout,
    },
    {
      id: 'spraying',
      title: 'Crop Spraying',
      description: 'Zone nozzle switches, pressure targets, tank monitoring, and spray logs.',
      meta: latest?.tankLevel != null ? `Tank ${latest.tankLevel.toFixed(0)}%` : 'Awaiting sensor',
      icon: Droplets,
    },
    {
      id: 'soil',
      title: 'Soil Monitoring',
      description: 'Moisture, pH, EC, and NPK readings with custom field thresholds.',
      meta: latest?.soilPh != null ? `pH ${latest.soilPh.toFixed(2)}` : 'Awaiting probe',
      icon: FlaskConical,
    },
    {
      id: 'gps',
      title: 'GPS Field Tracking',
      description: 'Interactive Google Maps satellite view, robot marker, and geofence zone.',
      meta: geofenceStatus,
      icon: MapPin,
    },
    {
      id: 'analytics',
      title: 'Analytics & Gmail',
      description: 'Trend charts from live or imported CSV readings plus report sharing.',
      meta: `${historyCount} telemetry records`,
      icon: BarChart3,
    },
  ];

  return (
    <div className="space-y-6 page-transition">
      {/* Premium Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[#DDF3DF]/25 shadow-[0_18px_42px_rgba(11,46,27,0.28)]">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${HERO_FARMLAND_URL})` }}
          role="img"
          aria-label="AgriBot operating across green crop rows at sunrise"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(108deg, rgba(11, 46, 27, 0.88) 0%, rgba(18, 61, 38, 0.72) 56%, rgba(11, 46, 27, 0.42) 100%)',
          }}
        />
        <div className="relative z-10 flex flex-col justify-between gap-6 p-7 sm:p-9 lg:flex-row lg:items-end lg:p-11">
          <div className="max-w-2xl">
            <div className="mb-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#DDF3DF]">
              <span className="font-display text-sm font-semibold tracking-wide text-white">
                AgriBot
              </span>
              <span aria-hidden="true">·</span>
              <span>{robotStateLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{operatingMode} Mode</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{gpsLabel}</span>
            </div>

            <h1
              className="font-display text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl"
              style={{ textWrap: 'balance' }}
            >
              Smart Farming. Smarter Future.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#E7F4E9] sm:text-base">
              Intelligent Agricultural Robotics for Precision Farming and Sustainable Agriculture.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('controls')}
              className="btn-agri-primary inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold whitespace-nowrap"
            >
              <span>Open Robot Controls</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onOpenEsp32}
              className="inline-flex items-center gap-2 rounded-xl border border-[#DDF3DF]/35 bg-white/12 px-4 py-3 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20 whitespace-nowrap"
            >
              <Wifi className="h-4 w-4" />
              <span>{esp32Status === 'connected' ? 'ESP32 Settings' : 'Connect ESP32'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Live Sensor Telemetry Grid */}
      <section className="glass-panel rounded-2xl p-6 sm:p-7">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[#228B45]/15 pb-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#0B2E1B]">
              Live ESP32 Sensor Telemetry
            </h2>
            <p className="mt-1 text-xs text-[#3E5C4A]">
              {latest
                ? `Last reading recorded ${new Date(latest.timestamp).toLocaleTimeString()} · Source: ${latest.source.toUpperCase()}`
                : 'No hardware packets received yet. Connect your ESP32 controller or log a manual field reading.'}
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold">
            <button
              type="button"
              onClick={() => onNavigate('gmail')}
              className="inline-flex items-center gap-1.5 text-[#228B45] hover:text-[#123D26] whitespace-nowrap"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Email snapshot</span>
            </button>
            <button
              type="button"
              onClick={onOpenEsp32}
              className="text-[#123D26] underline-offset-2 hover:underline whitespace-nowrap"
            >
              Configure endpoint
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
          {sensorCards.map((item) => (
            <div
              key={item.label}
              className="border-b border-[#228B45]/12 pb-3 sm:border-b-0 sm:pb-0"
            >
              <p className="text-xs font-medium text-[#3E5C4A]">{item.label}</p>
              <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#0B2E1B]">
                {item.value}
              </p>
              <p className="mt-0.5 text-[11px] text-[#55705F]">{item.target}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Module Directory */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {modules.map(({ id, title, description, meta, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => onNavigate(id)}
            className="glass-panel group flex flex-col justify-between rounded-2xl p-6 text-left transition-all hover:-translate-y-0.5 hover:bg-white/95"
          >
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#DDF3DF] text-[#123D26] transition-colors group-hover:bg-[#228B45] group-hover:text-white">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="text-xs font-medium text-[#3E5C4A] tabular-nums">{meta}</span>
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold text-[#0B2E1B]">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#3E5C4A]">{description}</p>
            </div>
            <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#228B45]">
              <span>Open module</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </div>
          </button>
        ))}
      </section>
    </div>
  );
};
