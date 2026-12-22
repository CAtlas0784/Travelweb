'use client';

/** Numbered stops, one colour per day, joined in visiting order, plus the stay. */

import * as React from 'react';
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { OSM_ATTRIBUTION, OSM_TILE_URL } from '@/lib/geo/basemaps';
import { DAY_COLORS } from './day-colors';

export interface PlanMapProps {
  days: Array<Array<{ slug: string; name: string; lat: number; lng: number }>>;
  stay: { name: string; lat: number; lng: number } | null;
}

/** Lucide "bed-double", as text because Leaflet icons are HTML strings. */
const BED =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8"/><path d="M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4"/><path d="M12 4v6"/><path d="M2 18h20"/></svg>';

function pin(text: string, color: string): L.DivIcon {
  return L.divIcon({
    className: 'siamatlas-marker',
    html: `<span style="display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:${color};color:#fff;font:700 14px Mali,sans-serif;border:3px solid #fff;box-shadow:0 3px 8px rgba(60,30,20,.45)">${text}</span>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

function Fit({ points }: { points: Array<[number, number]> }) {
  const map = useMap();
  const key = points.map((p) => p.join(',')).join(';');
  React.useEffect(() => {
    const parsed = key.split(';').filter(Boolean).map((p) => p.split(',').map(Number) as [number, number]);
    if (parsed.length > 0) map.fitBounds(parsed, { padding: [40, 40], maxZoom: 13, animate: false });
  }, [map, key]);
  return null;
}

export function PlanMap({ days, stay }: PlanMapProps) {
  const points: Array<[number, number]> = days.flat().map((s) => [s.lat, s.lng]);
  if (stay) points.push([stay.lat, stay.lng]);
  return (
    <MapContainer center={points[0] ?? [13.7, 100.5]} zoom={10} scrollWheelZoom={false} className="h-full w-full">
      <TileLayer attribution={OSM_ATTRIBUTION} url={OSM_TILE_URL} />
      <Fit points={points} />
      {days.map((day, d) => (
        <React.Fragment key={d}>
          <Polyline
            positions={day.map((s) => [s.lat, s.lng] as [number, number])}
            pathOptions={{ color: DAY_COLORS[d % DAY_COLORS.length], weight: 3, dashArray: '6 7' }}
          />
          {day.map((stop, n) => (
            <Marker
              key={stop.slug}
              position={[stop.lat, stop.lng]}
              icon={pin(String(n + 1), DAY_COLORS[d % DAY_COLORS.length])}
              title={stop.name}
            >
              <Popup>
                วันที่ {d + 1} จุดที่ {n + 1}: {stop.name}
              </Popup>
            </Marker>
          ))}
        </React.Fragment>
      ))}
      {stay && (
        <Marker position={[stay.lat, stay.lng]} icon={pin(BED, '#5b2c25')} title={stay.name}>
          <Popup>ที่พัก: {stay.name}</Popup>
        </Marker>
      )}
    </MapContainer>
  );
}
