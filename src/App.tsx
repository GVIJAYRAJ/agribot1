import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Menu, Sprout, Wifi } from 'lucide-react';
import { User } from 'firebase/auth';
import {
  CommandLogEntry,
  ConnectionStatus,
  Esp32Config,
  FieldOperationLog,
  GeofenceConfig,
  LatLngPoint,
  OperatingMode,
  PageId,
  SoilThresholds,
  TelemetryReading,
} from './types/agribot';
import { PAGE_BACKDROPS } from './config/backgrounds';
import {
  clearAccessToken,
  emailSignIn,
  emailSignUp,
  formatAuthError,
  googleSignIn,
  initAuth,
  logout,
  requestPasswordReset,
} from './lib/auth';
import {
  DEFAULT_ESP32_CONFIG,
  fetchEsp32Telemetry,
  isPointInsidePolygon,
  normalizeBaseUrl,
  parseEsp32Payload,
  sendEsp32HttpCommand,
} from './lib/esp32';
import { SignedOutLanding } from './components/SignedOutLanding';
import { Sidebar } from './components/Sidebar';
import { Esp32ConnectionModal } from './components/Esp32ConnectionModal';
import { OverviewPage } from './components/pages/OverviewPage';
import { ControlsPage } from './components/pages/ControlsPage';
import { SowingPage } from './components/pages/SowingPage';
import { SprayingPage } from './components/pages/SprayingPage';
import { SoilMonitoringPage } from './components/pages/SoilMonitoringPage';
import { GpsTrackingPage } from './components/pages/GpsTrackingPage';
import { AnalyticsPage } from './components/pages/AnalyticsPage';
import { GmailAlertsPage } from './components/pages/GmailAlertsPage';

const DEFAULT_THRESHOLDS: SoilThresholds = {
  moistureMin: 35,
  moistureMax: 65,
  phMin: 6.0,
  phMax: 7.2,
  tempMin: 16,
  tempMax: 28,
  ecMax: 2.0,
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export default function App() {
  // Google Maps Demo Key quota banner state (top-level so it persists across views)
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  // Firebase Auth & in-memory Gmail OAuth state
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [authSuccessNotice, setAuthSuccessNotice] = useState<string | null>(null);

  // App navigation & UI state
  const [activePage, setActivePage] = useState<PageId>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [esp32ModalOpen, setEsp32ModalOpen] = useState(false);
  const [operatingMode, setOperatingMode] = useState<OperatingMode>('Standby');

  // Persisted real hardware/operator state (no seeded/mock readings)
  const [esp32Config, setEsp32Config] = useState<Esp32Config>(() =>
    readStorage<Esp32Config>('agribot_esp32_config', DEFAULT_ESP32_CONFIG)
  );
  const [history, setHistory] = useState<TelemetryReading[]>(() =>
    readStorage<TelemetryReading[]>('agribot_telemetry_history', [])
  );
  const [operationLogs, setOperationLogs] = useState<FieldOperationLog[]>(() =>
    readStorage<FieldOperationLog[]>('agribot_operation_logs', [])
  );
  const [thresholds, setThresholds] = useState<SoilThresholds>(() =>
    readStorage<SoilThresholds>('agribot_thresholds', DEFAULT_THRESHOLDS)
  );
  const [geofence, setGeofence] = useState<GeofenceConfig>(() =>
    readStorage<GeofenceConfig>('agribot_geofence', { name: 'Primary Field', vertices: [] })
  );

  // Live ESP32 connection state
  const [esp32Status, setEsp32Status] = useState<ConnectionStatus>('disconnected');
  const [esp32Error, setEsp32Error] = useState<string | null>(null);
  const [commandLog, setCommandLog] = useState<CommandLogEntry[]>([]);
  const [isStreamingEnabled, setIsStreamingEnabled] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const pollRef = useRef<number | null>(null);

  useEffect(() => {
    const onQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, token) => {
        setUser(signedInUser);
        setAccessToken(token);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setUser(null);
        setAccessToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  // Persist operator config and recorded readings
  useEffect(() => {
    writeStorage('agribot_esp32_config', esp32Config);
  }, [esp32Config]);

  useEffect(() => {
    writeStorage('agribot_telemetry_history', history.slice(-250));
  }, [history]);

  useEffect(() => {
    writeStorage('agribot_operation_logs', operationLogs.slice(0, 200));
  }, [operationLogs]);

  useEffect(() => {
    writeStorage('agribot_thresholds', thresholds);
  }, [thresholds]);

  useEffect(() => {
    writeStorage('agribot_geofence', geofence);
  }, [geofence]);

  const stopEsp32Stream = useCallback(() => {
    if (pollRef.current !== null) {
      window.clearInterval(pollRef.current);
      pollRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
  }, []);

  const appendReading = useCallback((reading: TelemetryReading) => {
    setHistory((prev) => [...prev.slice(-249), reading]);
  }, []);

  useEffect(() => {
    if (!isStreamingEnabled || !esp32Config.endpointUrl.trim()) {
      stopEsp32Stream();
      return;
    }

    stopEsp32Stream();
    setEsp32Status('connecting');
    setEsp32Error(null);

    if (esp32Config.protocol === 'ws') {
      const normalized = normalizeBaseUrl(esp32Config.endpointUrl);
      const wsUrl = normalized.replace(/^http/i, 'ws');
      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          setEsp32Status('connected');
          setEsp32Error(null);
        };
        ws.onmessage = (event) => {
          try {
            const parsed = parseEsp32Payload(JSON.parse(String(event.data)));
            if (parsed) appendReading(parsed);
          } catch {
            // Ignore malformed non-JSON frame
          }
        };
        ws.onerror = () => {
          setEsp32Status('error');
          setEsp32Error('WebSocket connection failed. Verify controller address, CORS, and ws:// scheme.');
        };
        ws.onclose = () => {
          setEsp32Status((prev) => (prev === 'error' ? 'error' : 'disconnected'));
        };
      } catch (err) {
        setEsp32Status('error');
        setEsp32Error(err instanceof Error ? err.message : 'Unable to open WebSocket connection.');
      }
    } else {
      let cancelled = false;
      const pollOnce = async () => {
        try {
          const reading = await fetchEsp32Telemetry(esp32Config);
          if (cancelled) return;
          appendReading(reading);
          setEsp32Status('connected');
          setEsp32Error(null);
        } catch (err) {
          if (cancelled) return;
          setEsp32Status('error');
          setEsp32Error(
            err instanceof Error
              ? err.message
              : 'Unable to reach ESP32 telemetry endpoint.'
          );
        }
      };

      pollOnce();
      pollRef.current = window.setInterval(pollOnce, Math.max(1000, esp32Config.pollIntervalMs));
      return () => {
        cancelled = true;
        stopEsp32Stream();
      };
    }

    return () => {
      stopEsp32Stream();
    };
  }, [isStreamingEnabled, esp32Config, appendReading, stopEsp32Stream]);

  const handleConnectEsp32 = (nextConfig: Esp32Config) => {
    setEsp32Config(nextConfig);
    if (!nextConfig.endpointUrl.trim()) {
      setEsp32Error('Enter a valid ESP32 endpoint URL (e.g., http://192.168.1.50).');
      return;
    }
    setIsStreamingEnabled(true);
  };

  const handleDisconnectEsp32 = () => {
    setIsStreamingEnabled(false);
    stopEsp32Stream();
    setEsp32Status('disconnected');
    setEsp32Error(null);
  };

  const handleSendCommand = useCallback(
    async (action: string, params: Record<string, string | number | boolean> = {}) => {
      const payloadStr = Object.entries(params)
        .map(([k, v]) => `${k}=${v}`)
        .join(' ');
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      if (esp32Config.protocol === 'ws' && wsRef.current?.readyState === WebSocket.OPEN) {
        try {
          wsRef.current.send(JSON.stringify({ action, ...params }));
          setCommandLog((prev) => [
            { id, timestamp: Date.now(), command: action, payload: payloadStr, status: 'sent', detail: 'WebSocket' },
            ...prev.slice(0, 49),
          ]);
          return;
        } catch (err) {
          setCommandLog((prev) => [
            {
              id,
              timestamp: Date.now(),
              command: action,
              payload: payloadStr,
              status: 'failed',
              detail: err instanceof Error ? err.message : 'WS error',
            },
            ...prev.slice(0, 49),
          ]);
          return;
        }
      }

      if (esp32Status === 'connected' && esp32Config.endpointUrl.trim()) {
        try {
          const detail = await sendEsp32HttpCommand(esp32Config, action, params);
          setCommandLog((prev) => [
            { id, timestamp: Date.now(), command: action, payload: payloadStr, status: 'sent', detail },
            ...prev.slice(0, 49),
          ]);
        } catch (err) {
          setCommandLog((prev) => [
            {
              id,
              timestamp: Date.now(),
              command: action,
              payload: payloadStr,
              status: 'failed',
              detail: err instanceof Error ? err.message : 'HTTP error',
            },
            ...prev.slice(0, 49),
          ]);
        }
      } else {
        setCommandLog((prev) => [
          {
            id,
            timestamp: Date.now(),
            command: action,
            payload: payloadStr,
            status: 'local',
            detail: 'Connect ESP32 to send hardware commands',
          },
          ...prev.slice(0, 49),
        ]);
      }
    },
    [esp32Config, esp32Status]
  );

  const handleGoogleLogin = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    setAuthSuccessNotice(null);
    try {
      const result = await googleSignIn();
      setUser(result.user);
      setAccessToken(result.accessToken);
      setNeedsAuth(false);
    } catch (err) {
      setAuthNotice(formatAuthError(err));
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleEmailAuth = async (mode: 'signin' | 'signup', email: string, password: string) => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    setAuthSuccessNotice(null);
    try {
      const signedInUser =
        mode === 'signin'
          ? await emailSignIn(email, password)
          : await emailSignUp(email, password);
      setUser(signedInUser);
      setAccessToken(null);
      setNeedsAuth(false);
    } catch (err) {
      setAuthNotice(formatAuthError(err));
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleResetPassword = async (email: string) => {
    setAuthNotice(null);
    setAuthSuccessNotice(null);
    if (!email.trim()) {
      setAuthNotice('Enter your email address above first to receive a password reset link.');
      return;
    }
    setIsLoggingIn(true);
    try {
      await requestPasswordReset(email);
      setAuthSuccessNotice(`Password reset email sent to ${email.trim()}.`);
    } catch (err) {
      setAuthNotice(formatAuthError(err));
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setAccessToken(null);
    setNeedsAuth(true);
  };

  const handleAuthExpired = useCallback(() => {
    clearAccessToken();
    setAccessToken(null);
    setNeedsAuth(true);
    setAuthNotice('Your Gmail session expired. Please sign in again to continue.');
  }, []);

  const latest = history.length > 0 ? history[history.length - 1] : null;

  const geofenceStatus = useMemo(() => {
    if (geofence.vertices.length < 3) return 'No boundary';
    if (latest?.lat == null || latest?.lng == null) {
      return `${geofence.vertices.length} boundary pts`;
    }
    return isPointInsidePolygon({ lat: latest.lat, lng: latest.lng }, geofence.vertices)
      ? 'Inside boundary'
      : 'Outside boundary';
  }, [geofence.vertices, latest]);

  const handleRecordDeviceGps = (point: LatLngPoint) => {
    appendReading({
      timestamp: Date.now(),
      soilMoisture: latest?.soilMoisture ?? null,
      soilTemperature: latest?.soilTemperature ?? null,
      soilPh: latest?.soilPh ?? null,
      soilEc: latest?.soilEc ?? null,
      airTemperature: latest?.airTemperature ?? null,
      humidity: latest?.humidity ?? null,
      nitrogen: latest?.nitrogen ?? null,
      phosphorus: latest?.phosphorus ?? null,
      potassium: latest?.potassium ?? null,
      battery: latest?.battery ?? null,
      hopperLevel: latest?.hopperLevel ?? null,
      tankLevel: latest?.tankLevel ?? null,
      flowRate: latest?.flowRate ?? null,
      speed: latest?.speed ?? null,
      heading: latest?.heading ?? null,
      lat: point.lat,
      lng: point.lng,
      satellites: latest?.satellites ?? null,
      source: 'device-gps',
    });
  };

  const handleAddOperationLog = (entry: Omit<FieldOperationLog, 'id' | 'timestamp'>) => {
    setOperationLogs((prev) => [
      { ...entry, id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, timestamp: Date.now() },
      ...prev,
    ]);
  };

  const quotaBanner = mapsQuotaExceeded ? (
    <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
      <span>
        Google Maps Platform quota reached. If you are the app owner, visit{' '}
        <a
          href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
          target="_blank"
          rel="noopener noreferrer"
          className="underline font-semibold text-amber-950 hover:text-amber-800"
        >
          maps developer site
        </a>{' '}
        for instructions to update your account.
      </span>
    </div>
  ) : null;

  if (isCheckingAuth) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0B2E1B] text-[#DDF3DF]">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#228B45] to-[#55B76A] text-white shadow-lg">
          <Sprout className="h-6 w-6 animate-pulse" />
        </span>
        <p className="mt-4 font-display text-lg font-medium">Loading AgriBot...</p>
      </div>
    );
  }

  if (needsAuth) {
    return (
      <>
        {quotaBanner}
        <SignedOutLanding
          onGoogleSignIn={handleGoogleLogin}
          onEmailAuth={handleEmailAuth}
          onResetPassword={handleResetPassword}
          isSigningIn={isLoggingIn}
          notice={authNotice}
          successNotice={authSuccessNotice}
        />
      </>
    );
  }

  const backdrop = PAGE_BACKDROPS[activePage];

  return (
    <div className="relative flex min-h-screen w-full flex-col bg-[#0B2E1B]">
      {quotaBanner}

      {/* Full-screen responsive agricultural landscape background with smooth crossfade */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        {(Object.keys(PAGE_BACKDROPS) as PageId[]).map((pageKey) => {
          const item = PAGE_BACKDROPS[pageKey];
          const isCurrent = pageKey === activePage;
          return (
            <div
              key={pageKey}
              className={`agri-bg-layer absolute inset-0 transition-opacity duration-500 ${
                isCurrent ? 'opacity-100' : 'opacity-0'
              }`}
              style={{ backgroundImage: `url(${item.imageUrl})` }}
              aria-hidden="true"
            />
          );
        })}
        <div
          className="absolute inset-0 transition-all duration-500"
          style={{ background: backdrop.overlayGradient }}
          aria-hidden="true"
        />
      </div>

      <div className="relative z-10 flex min-h-screen w-full flex-1">
        <Sidebar
          activePage={activePage}
          onSelectPage={setActivePage}
          esp32Status={esp32Status}
          onOpenEsp32={() => setEsp32ModalOpen(true)}
          user={user}
          onLogout={handleLogout}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Compact top bar — well under 15% mobile viewport cap */}
          <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-white/12 bg-[#0B2E1B]/55 px-4 py-3 backdrop-blur-md sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white hover:bg-white/12 lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <span className="truncate font-display text-sm font-semibold text-white sm:text-base">
                {backdrop.label}
              </span>
            </div>

            <div className="flex items-center gap-4 shrink-0 text-xs font-medium text-[#DDF3DF]">
              <span className="hidden sm:inline whitespace-nowrap">
                {operatingMode} Mode
              </span>
              <button
                type="button"
                onClick={() => setEsp32ModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/12 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/20 whitespace-nowrap"
              >
                <Wifi className={`h-3.5 w-3.5 ${esp32Status === 'connected' ? 'text-[#55B76A]' : 'text-[#DDF3DF]'}`} />
                <span>
                  {esp32Status === 'connected' ? 'ESP32 Live' : 'ESP32 Setup'}
                </span>
              </button>
            </div>
          </header>

          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            {activePage === 'overview' && (
              <OverviewPage
                latest={latest}
                esp32Status={esp32Status}
                operatingMode={operatingMode}
                gpsActive={history.some((r) => r.source === 'device-gps')}
                geofenceStatus={geofenceStatus}
                historyCount={history.length}
                onNavigate={setActivePage}
                onOpenEsp32={() => setEsp32ModalOpen(true)}
              />
            )}

            {activePage === 'controls' && (
              <ControlsPage
                esp32Status={esp32Status}
                operatingMode={operatingMode}
                onChangeMode={setOperatingMode}
                latest={latest}
                commandLog={commandLog}
                onSendCommand={handleSendCommand}
                onClearLog={() => setCommandLog([])}
                onOpenEsp32={() => setEsp32ModalOpen(true)}
              />
            )}

            {activePage === 'sowing' && (
              <SowingPage
                latest={latest}
                logs={operationLogs}
                onAddLog={handleAddOperationLog}
                onSendCommand={handleSendCommand}
              />
            )}

            {activePage === 'spraying' && (
              <SprayingPage
                latest={latest}
                logs={operationLogs}
                onAddLog={handleAddOperationLog}
                onSendCommand={handleSendCommand}
              />
            )}

            {activePage === 'soil' && (
              <SoilMonitoringPage
                latest={latest}
                history={history}
                thresholds={thresholds}
                onUpdateThresholds={setThresholds}
                onLogManualReading={appendReading}
              />
            )}

            {activePage === 'gps' && (
              <GpsTrackingPage
                latest={latest}
                history={history}
                geofence={geofence}
                onUpdateGeofence={setGeofence}
                onRecordDeviceGps={handleRecordDeviceGps}
              />
            )}

            {activePage === 'analytics' && (
              <AnalyticsPage
                history={history}
                operationLogs={operationLogs}
                onImportReadings={(readings) =>
                  setHistory((prev) => [...prev, ...readings].slice(-250))
                }
                onClearHistory={() => setHistory([])}
                onOpenEsp32={() => setEsp32ModalOpen(true)}
              />
            )}

            {activePage === 'gmail' && (
              <GmailAlertsPage
                accessToken={accessToken}
                userEmail={user?.email ?? null}
                latest={latest}
                operatingMode={operatingMode}
                onAuthExpired={handleAuthExpired}
                onConnectGmail={handleGoogleLogin}
                isConnectingGmail={isLoggingIn}
              />
            )}
          </main>
        </div>
      </div>

      <Esp32ConnectionModal
        isOpen={esp32ModalOpen}
        onClose={() => setEsp32ModalOpen(false)}
        config={esp32Config}
        status={esp32Status}
        errorMessage={esp32Error}
        lastUpdated={latest?.timestamp ?? null}
        onConnect={handleConnectEsp32}
        onDisconnect={handleDisconnectEsp32}
      />
    </div>
  );
}
