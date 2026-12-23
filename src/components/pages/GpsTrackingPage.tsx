/// <reference types="google.maps" />
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useMap,
  useMapsLibrary,
  useAdvancedMarkerRef,
} from '@vis.gl/react-google-maps';
import { Crosshair, LocateFixed, Pentagon, Trash2, Undo2 } from 'lucide-react';
import { GeofenceConfig, LatLngPoint, TelemetryReading } from '../../types/agribot';
import { isPointInsidePolygon } from '../../lib/esp32';

interface GpsTrackingPageProps {
  latest: TelemetryReading | null;
  history: TelemetryReading[];
  geofence: GeofenceConfig;
  onUpdateGeofence: (next: GeofenceConfig) => void;
  onRecordDeviceGps: (point: LatLngPoint) => void;
}

const DEFAULT_MAP_CENTER: LatLngPoint = { lat: 36.7378, lng: -119.7871 };

interface FieldOverlaysProps {
  trail: LatLngPoint[];
  geofence: GeofenceConfig;
  mapTypeId: string;
}

const FieldOverlays: React.FC<FieldOverlaysProps> = ({ trail, geofence, mapTypeId }) => {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');
  const polylineRef = useRef<google.maps.Polyline | null>(null);
  const polygonRef = useRef<google.maps.Polygon | null>(null);

  useEffect(() => {
    if (!map) return;
    map.setMapTypeId(mapTypeId);
  }, [map, mapTypeId]);

  useEffect(() => {
    if (!map || !mapsLib) return;
    if (!polylineRef.current) {
      polylineRef.current = new mapsLib.Polyline({
        strokeColor: '#55B76A',
        strokeOpacity: 0.92,
        strokeWeight: 4,
        geodesic: true,
        map,
      });
    }
    polylineRef.current.setPath(trail);
  }, [map, mapsLib, trail]);

  useEffect(() => {
    if (!map || !mapsLib) return;
    if (!polygonRef.current) {
      polygonRef.current = new mapsLib.Polygon({
        strokeColor: '#228B45',
        strokeOpacity: 0.95,
        strokeWeight: 2,
        fillColor: '#55B76A',
        fillOpacity: 0.2,
        clickable: false,
        map,
      });
    }
    polygonRef.current.setPath(geofence.vertices);
  }, [map, mapsLib, geofence.vertices]);

  useEffect(() => {
    return () => {
      polylineRef.current?.setMap(null);
      polylineRef.current = null;
      polygonRef.current?.setMap(null);
      polygonRef.current = null;
    };
  }, []);

  return null;
};

interface RobotMarkerProps {
  position: LatLngPoint;
  sourceLabel: string;
  satellites: number | null;
  geofenceLabel: string;
}

const RobotMarker: React.FC<RobotMarkerProps> = ({
  position,
  sourceLabel,
  satellites,
  geofenceLabel,
}) => {
  const [infoOpen, setInfoOpen] = useState(false);
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={position}
        title="AgriBot position"
        onClick={() => setInfoOpen(true)}
      >
        <Pin background="#228B45" borderColor="#0B2E1B" glyphColor="#FFFFFF" scale={1.15} />
      </AdvancedMarker>
      {infoOpen && marker && (
        <InfoWindow anchor={marker} maxWidth={260} onCloseClick={() => setInfoOpen(false)}>
          <div className="p-1 text-xs text-[#0B2E1B]">
            <p className="font-semibold">AgriBot Telemetry Position</p>
            <p className="mt-1 font-mono tabular-nums">
              {position.lat.toFixed(6)}, {position.lng.toFixed(6)}
            </p>
            <p className="mt-1 text-[#3E5C4A]">
              Source: {sourceLabel}
              {satellites != null ? ` · ${satellites} sats` : ''}
            </p>
            <p className="mt-0.5 font-medium text-[#123D26]">Boundary: {geofenceLabel}</p>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

export const GpsTrackingPage: React.FC<GpsTrackingPageProps> = ({
  latest,
  history,
  geofence,
  onUpdateGeofence,
  onRecordDeviceGps,
}) => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

  const [mapTypeId, setMapTypeId] = useState<'hybrid' | 'satellite' | 'roadmap' | 'terrain'>(
    'hybrid'
  );
  const [drawMode, setDrawMode] = useState(false);
  const [center, setCenter] = useState<LatLngPoint>(() =>
    latest?.lat != null && latest?.lng != null
      ? { lat: latest.lat, lng: latest.lng }
      : DEFAULT_MAP_CENTER
  );
  const [zoom, setZoom] = useState(16);
  const [latInput, setLatInput] = useState('');
  const [lngInput, setLngInput] = useState('');
  const [gpsNotice, setGpsNotice] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  const trail = useMemo<LatLngPoint[]>(
    () =>
      history
        .filter((r) => r.lat != null && r.lng != null)
        .map((r) => ({ lat: r.lat as number, lng: r.lng as number })),
    [history]
  );

  const robotPos = useMemo<LatLngPoint | null>(() => {
    if (latest?.lat != null && latest?.lng != null) {
      return { lat: latest.lat, lng: latest.lng };
    }
    return null;
  }, [latest]);

  const geofenceLabel = useMemo(() => {
    if (geofence.vertices.length < 3) return 'No boundary set';
    if (!robotPos) return `${geofence.vertices.length}-point boundary saved`;
    return isPointInsidePolygon(robotPos, geofence.vertices)
      ? 'Inside field boundary'
      : 'Outside field boundary';
  }, [geofence.vertices, robotPos]);

  useEffect(() => {
    if (robotPos) {
      setCenter(robotPos);
    }
  }, [robotPos?.lat, robotPos?.lng]);

  const handleUseDeviceGps = () => {
    if (!navigator.geolocation) {
      setGpsNotice('Geolocation is not supported in this browser.');
      return;
    }
    setLocating(true);
    setGpsNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const point = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCenter(point);
        setZoom(18);
        onRecordDeviceGps(point);
        setLocating(false);
        setGpsNotice(`Updated from device GPS (±${Math.round(pos.coords.accuracy)} m).`);
      },
      (err) => {
        setLocating(false);
        setGpsNotice(err.message || 'Unable to retrieve device GPS coordinates.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleJumpCoordinates = (e: React.FormEvent) => {
    e.preventDefault();
    const lat = Number(latInput);
    const lng = Number(lngInput);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      setGpsNotice('Enter valid latitude (-90 to 90) and longitude (-180 to 180).');
      return;
    }
    setCenter({ lat, lng });
    setZoom(18);
    setGpsNotice(`Centered map on ${lat.toFixed(5)}, ${lng.toFixed(5)}.`);
  };

  const handleMapClick = (ev: { detail?: { latLng?: { lat: number; lng: number } | null } }) => {
    if (!drawMode || !ev.detail?.latLng) return;
    const { lat, lng } = ev.detail.latLng;
    onUpdateGeofence({
      ...geofence,
      vertices: [...geofence.vertices, { lat, lng }],
    });
  };

  return (
    <div className="space-y-5 page-transition">
      <section className="glass-panel rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#3E5C4A]">
              <span>Operator GPS Visualization &amp; Geofence Monitoring</span>
              <span className="mx-2" aria-hidden="true">
                ·
              </span>
              <span>{geofenceLabel}</span>
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-[#0B2E1B] sm:text-3xl">
              GPS Field Tracking
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-xl bg-[#F4F7F4] p-1">
              {(['hybrid', 'satellite', 'terrain', 'roadmap'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setMapTypeId(type)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors whitespace-nowrap ${
                    mapTypeId === type
                      ? 'bg-[#123D26] text-white'
                      : 'text-[#3E5C4A] hover:text-[#0B2E1B]'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleUseDeviceGps}
              disabled={locating}
              className="btn-agri-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap"
            >
              <LocateFixed className="h-3.5 w-3.5" />
              <span>{locating ? 'Locating...' : 'Use Device GPS'}</span>
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[#228B45]/15 pt-4">
          <button
            type="button"
            onClick={() => setDrawMode((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              drawMode
                ? 'border-[#228B45] bg-[#228B45] text-white'
                : 'border-[#228B45]/25 bg-white text-[#123D26] hover:bg-[#F4F7F4]'
            }`}
          >
            <Pentagon className="h-3.5 w-3.5" />
            <span>{drawMode ? 'Done Drawing Boundary' : 'Draw Field Boundary'}</span>
          </button>

          {geofence.vertices.length > 0 && (
            <>
              <button
                type="button"
                onClick={() =>
                  onUpdateGeofence({
                    ...geofence,
                    vertices: geofence.vertices.slice(0, -1),
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#228B45]/25 bg-white px-3 py-2 text-xs font-semibold text-[#123D26] hover:bg-[#F4F7F4] whitespace-nowrap"
              >
                <Undo2 className="h-3.5 w-3.5" />
                <span>Undo Point</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdateGeofence({ ...geofence, vertices: [] })}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#B91C1C]/25 bg-white px-3 py-2 text-xs font-semibold text-[#B91C1C] hover:bg-red-50 whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear Boundary</span>
              </button>
            </>
          )}

          <form onSubmit={handleJumpCoordinates} className="ml-auto flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={latInput}
              onChange={(e) => setLatInput(e.target.value)}
              placeholder="Latitude"
              className="w-28 rounded-lg border border-[#228B45]/25 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums text-[#0B2E1B] outline-none focus:border-[#228B45]"
            />
            <input
              type="text"
              value={lngInput}
              onChange={(e) => setLngInput(e.target.value)}
              placeholder="Longitude"
              className="w-28 rounded-lg border border-[#228B45]/25 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums text-[#0B2E1B] outline-none focus:border-[#228B45]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg border border-[#228B45]/25 bg-white px-3 py-1.5 text-xs font-semibold text-[#123D26] hover:bg-[#F4F7F4] whitespace-nowrap"
            >
              <Crosshair className="h-3.5 w-3.5 text-[#228B45]" />
              <span>Center Map</span>
            </button>
          </form>
        </div>

        {gpsNotice && <p className="mt-3 text-xs font-medium text-[#123D26]">{gpsNotice}</p>}
      </section>

      {/* Google Maps Viewport — fully visible, crisp, non-transparent */}
      <section className="overflow-hidden rounded-2xl border border-[#DDF3DF]/35 bg-white shadow-[0_18px_42px_rgba(11,46,27,0.28)]">
        {!apiKey ? (
          <div className="flex h-[500px] flex-col items-center justify-center bg-[#F4F7F4] p-8 text-center">
            <h2 className="font-display text-xl font-semibold text-[#0B2E1B]">
              Google Maps API key not configured
            </h2>
            <p className="mt-2 max-w-md text-sm text-[#3E5C4A]">
              Enable Google Maps in AI Studio settings to load interactive satellite field maps,
              robot markers, and geofence overlays.
            </p>
          </div>
        ) : (
          <div className="h-[520px] w-full">
            <APIProvider apiKey={apiKey} libraries={['marker']}>
              <GoogleMap
                mapId="DEMO_MAP_ID"
                defaultCenter={center}
                center={center}
                defaultZoom={zoom}
                zoom={zoom}
                onCameraChanged={(ev) => {
                  if (ev.detail.center) setCenter(ev.detail.center);
                  if (typeof ev.detail.zoom === 'number') setZoom(ev.detail.zoom);
                }}
                onClick={handleMapClick}
                gestureHandling="greedy"
                mapTypeControl={false}
                streetViewControl={false}
                fullscreenControl={true}
                internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                style={{ width: '100%', height: '100%' }}
              >
                <FieldOverlays trail={trail} geofence={geofence} mapTypeId={mapTypeId} />
                {robotPos && (
                  <RobotMarker
                    position={robotPos}
                    sourceLabel={latest?.source === 'esp32' ? 'ESP32 GPS' : 'Device GPS'}
                    satellites={latest?.satellites ?? null}
                    geofenceLabel={geofenceLabel}
                  />
                )}
              </GoogleMap>
            </APIProvider>
          </div>
        )}
      </section>

      <section className="glass-panel grid grid-cols-2 gap-4 rounded-2xl p-5 sm:grid-cols-4">
        <div>
          <p className="text-xs font-medium text-[#3E5C4A]">Latitude</p>
          <p className="mt-1 font-mono text-base font-semibold tabular-nums text-[#0B2E1B]">
            {robotPos ? robotPos.lat.toFixed(6) : '—'}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-[#3E5C4A]">Longitude</p>
          <p className="mt-1 font-mono text-base font-semibold tabular-nums text-[#0B2E1B]">
            {robotPos ? robotPos.lng.toFixed(6) : '—'}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-[#3E5C4A]">Trail Points</p>
          <p className="mt-1 font-mono text-base font-semibold tabular-nums text-[#0B2E1B]">
            {trail.length}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-[#3E5C4A]">Boundary Vertices</p>
          <p className="mt-1 font-mono text-base font-semibold tabular-nums text-[#0B2E1B]">
            {geofence.vertices.length}
          </p>
        </div>
      </section>
    </div>
  );
};
