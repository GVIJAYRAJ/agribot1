import { Esp32Config, LatLngPoint, TelemetryReading } from '../types/agribot';

export const DEFAULT_ESP32_CONFIG: Esp32Config = {
  endpointUrl: '',
  protocol: 'http',
  pollIntervalMs: 3000,
  telemetryPath: '/status',
  commandPath: '/cmd',
  authToken: '',
};

function toNum(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function pickNumber(obj: Record<string, unknown>, keys: string[]): number | null {
  for (const key of keys) {
    if (key in obj) {
      const n = toNum(obj[key]);
      if (n !== null) return n;
    }
  }
  return null;
}

/**
 * Parses live JSON payloads emitted by common ESP32 AgriBot firmware schemas.
 * Returns null values for fields not present — never fabricates missing readings.
 */
export function parseEsp32Payload(raw: unknown): TelemetryReading | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;
  const gps = (data.gps && typeof data.gps === 'object' ? data.gps : {}) as Record<string, unknown>;
  const soil = (data.soil && typeof data.soil === 'object' ? data.soil : {}) as Record<string, unknown>;
  const npk = (data.npk && typeof data.npk === 'object' ? data.npk : {}) as Record<string, unknown>;

  return {
    timestamp: Date.now(),
    soilMoisture: pickNumber(data, ['soilMoisture', 'soil_moisture', 'moisture']) ?? pickNumber(soil, ['moisture']),
    soilTemperature:
      pickNumber(data, ['soilTemperature', 'soil_temperature', 'soilTemp', 'soil_temp']) ??
      pickNumber(soil, ['temperature', 'temp']),
    soilPh: pickNumber(data, ['soilPh', 'soil_ph', 'ph']) ?? pickNumber(soil, ['ph']),
    soilEc: pickNumber(data, ['soilEc', 'soil_ec', 'ec', 'conductivity']) ?? pickNumber(soil, ['ec']),
    airTemperature: pickNumber(data, ['airTemperature', 'air_temperature', 'airTemp', 'temperature', 'temp']),
    humidity: pickNumber(data, ['humidity', 'airHumidity', 'air_humidity', 'rh']),
    nitrogen: pickNumber(data, ['nitrogen', 'n', 'N']) ?? pickNumber(npk, ['n', 'N', 'nitrogen']),
    phosphorus: pickNumber(data, ['phosphorus', 'p', 'P']) ?? pickNumber(npk, ['p', 'P', 'phosphorus']),
    potassium: pickNumber(data, ['potassium', 'k', 'K']) ?? pickNumber(npk, ['k', 'K', 'potassium']),
    battery: pickNumber(data, ['battery', 'batteryPct', 'battery_pct', 'batt']),
    hopperLevel: pickNumber(data, ['hopperLevel', 'hopper_level', 'seedLevel', 'seed_level', 'hopper']),
    tankLevel: pickNumber(data, ['tankLevel', 'tank_level', 'sprayLevel', 'spray_level', 'tank']),
    flowRate: pickNumber(data, ['flowRate', 'flow_rate', 'flow']),
    speed: pickNumber(data, ['speed', 'velocity', 'speedMs']),
    heading: pickNumber(data, ['heading', 'yaw', 'bearing']),
    lat: pickNumber(data, ['lat', 'latitude']) ?? pickNumber(gps, ['lat', 'latitude']),
    lng: pickNumber(data, ['lng', 'lon', 'longitude']) ?? pickNumber(gps, ['lng', 'lon', 'longitude']),
    satellites: pickNumber(data, ['satellites', 'sats']) ?? pickNumber(gps, ['satellites', 'sats']),
    source: 'esp32',
  };
}

export function normalizeBaseUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed) || /^wss?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `http://${trimmed}`;
}

export async function fetchEsp32Telemetry(
  config: Esp32Config,
  timeoutMs = 5000
): Promise<TelemetryReading> {
  const base = normalizeBaseUrl(config.endpointUrl);
  if (!base) {
    throw new Error('Enter an ESP32 endpoint URL first.');
  }
  const path = config.telemetryPath.startsWith('/')
    ? config.telemetryPath
    : `/${config.telemetryPath}`;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${base}${path}`, {
      method: 'GET',
      signal: controller.signal,
      headers: config.authToken ? { Authorization: `Bearer ${config.authToken}` } : undefined,
    });
    if (!res.ok) {
      throw new Error(`ESP32 returned HTTP ${res.status}`);
    }
    const json = await res.json();
    const parsed = parseEsp32Payload(json);
    if (!parsed) {
      throw new Error('Invalid JSON telemetry format received from ESP32.');
    }
    return parsed;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function sendEsp32HttpCommand(
  config: Esp32Config,
  action: string,
  params: Record<string, string | number | boolean> = {},
  timeoutMs = 4000
): Promise<string> {
  const base = normalizeBaseUrl(config.endpointUrl);
  if (!base) {
    throw new Error('No ESP32 endpoint configured.');
  }
  const path = config.commandPath.startsWith('/') ? config.commandPath : `/${config.commandPath}`;
  const query = new URLSearchParams({ action });
  for (const [k, v] of Object.entries(params)) {
    query.set(k, String(v));
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${base}${path}?${query.toString()}`, {
      method: 'POST',
      signal: controller.signal,
      headers: config.authToken ? { Authorization: `Bearer ${config.authToken}` } : undefined,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const text = await res.text();
    return text.trim() || `OK (${res.status})`;
  } finally {
    window.clearTimeout(timer);
  }
}

export function isPointInsidePolygon(point: LatLngPoint, polygon: LatLngPoint[]): boolean {
  if (polygon.length < 3) return true;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].lat;
    const yi = polygon[i].lng;
    const xj = polygon[j].lat;
    const yj = polygon[j].lng;
    const intersect =
      yi > point.lng !== yj > point.lng &&
      point.lat < ((xj - xi) * (point.lng - yi)) / (yj - yi + Number.EPSILON) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function exportRowsToCsv(filename: string, rows: Record<string, string | number | null | undefined>[]) {
  if (rows.length === 0) return;
  const headerSet: string[] = [];
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      if (!headerSet.includes(key)) headerSet.push(key);
    }
  }
  const escapeCell = (val: string | number | null | undefined) => {
    const s = val === null || val === undefined ? '' : String(val);
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = [
    headerSet.join(','),
    ...rows.map((row) => headerSet.map((h) => escapeCell(row[h])).join(',')),
  ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function parseCsvTelemetry(csvText: string): TelemetryReading[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
  const results: TelemetryReading[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cells = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    const record: Record<string, unknown> = {};
    headers.forEach((h, idx) => {
      record[h] = cells[idx];
    });
    const parsed = parseEsp32Payload(record);
    if (!parsed) continue;
    const rawTs = record.timestamp ?? record.time ?? record.date;
    if (typeof rawTs === 'string' && rawTs.trim()) {
      const tsNum = Number(rawTs);
      const tsDate = Number.isFinite(tsNum) ? tsNum : Date.parse(rawTs);
      if (Number.isFinite(tsDate)) {
        parsed.timestamp = tsDate;
      }
    }
    parsed.source = 'csv';
    results.push(parsed);
  }
  return results;
}
