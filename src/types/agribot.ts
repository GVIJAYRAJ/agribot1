export type PageId =
  | 'overview'
  | 'controls'
  | 'sowing'
  | 'spraying'
  | 'soil'
  | 'gps'
  | 'analytics'
  | 'gmail';

export type ConnectionProtocol = 'http' | 'ws';
export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';
export type OperatingMode = 'Manual' | 'Assist' | 'Standby';

export interface Esp32Config {
  endpointUrl: string;
  protocol: ConnectionProtocol;
  pollIntervalMs: number;
  commandPath: string;
  telemetryPath: string;
  authToken?: string;
}

export interface TelemetryReading {
  timestamp: number;
  soilMoisture: number | null; // %
  soilTemperature: number | null; // °C
  soilPh: number | null; // pH
  soilEc: number | null; // mS/cm
  airTemperature: number | null; // °C
  humidity: number | null; // %
  nitrogen: number | null; // mg/kg
  phosphorus: number | null; // mg/kg
  potassium: number | null; // mg/kg
  battery: number | null; // %
  hopperLevel: number | null; // % seed hopper
  tankLevel: number | null; // % spray tank
  flowRate: number | null; // L/min
  speed: number | null; // m/s
  heading: number | null; // deg
  lat: number | null;
  lng: number | null;
  satellites: number | null;
  source: 'esp32' | 'device-gps' | 'manual' | 'csv';
}

export interface CommandLogEntry {
  id: string;
  timestamp: number;
  command: string;
  payload?: string;
  status: 'sent' | 'failed' | 'local';
  detail: string;
}

export interface FieldOperationLog {
  id: string;
  timestamp: number;
  type: 'sowing' | 'spraying' | 'soil';
  label: string;
  notes: string;
  metrics: Record<string, string | number | null>;
}

export interface SoilThresholds {
  moistureMin: number;
  moistureMax: number;
  phMin: number;
  phMax: number;
  tempMin: number;
  tempMax: number;
  ecMax: number;
}

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface GeofenceConfig {
  name: string;
  vertices: LatLngPoint[];
}

export interface GmailSummary {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  to: string;
  date: string;
  snippet: string;
  body?: string;
  labelIds: string[];
}

export interface PendingEmailDraft {
  to: string;
  subject: string;
  body: string;
}
