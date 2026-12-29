'use client';

/**
 * Map discovery: Leaflet + OpenStreetMap tiles (attribution required and
 * shown). Markers come from the public /api/places endpoint — the same
 * dataset the explore page uses, no separate data path.
 */

import * as React from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import Link from 'next/link';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Card, Badge, Skeleton } from '@/components/ui/primitives';
import { STATIC_SITE } from '@/lib/site';

interface MapPlace {
  id: string;
  slug: string;
  nameTh: string;
  nameEn: string | null;
  latitude: number | null;
  longitude: number | null;
  provinceSlug: string | null;
}

// Default view: center of Thailand.
const THAILAND_CENTER: [number, number] = [15.1, 101.0];
const DEFAULT_ZOOM = 6;

async function findPlaces(search: string): Promise<MapPlace[]> {
  if (STATIC_SITE) {
    const [{ loadPlaces }, { listPlaces }] = await Promise.all([
      import('@/lib/browser-data'),
      import('@/lib/data-sources/store'),
    ]);
    await loadPlaces();
    return listPlaces({ search, sort: 'newest', pageSize: 48 }).places;
  }
  const params = new URLSearchParams({ pageSize: '48', sort: 'newest' });
  if (search) params.set('search', search);
  const response = await fetch(`/api/places?${params.toString()}`);
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as
      | { error?: { message?: string } }
      | null;
    throw new Error(body?.error?.message ?? `Request failed (${response.status})`);
  }
  return ((await response.json()) as { places: MapPlace[] }).places;
}

function FlyToBounds({ bounds }: { bounds: [[number, number], [number, number]] | null }) {
  const map = useMap();
  React.useEffect(() => {
    if (bounds) map.fitBounds(bounds, { padding: [40, 40] });
  }, [bounds, map]);
  return null;
}

export function MapDiscovery() {
  const [places, setPlaces] = React.useState<MapPlace[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [bounds, setBounds] = React.useState<[[number, number], [number, number]] | null>(null);
  const [query, setQuery] = React.useState('');

  const load = React.useCallback(async (search: string) => {
    setPlaces(null);
    setError(null);
    try {
      const found = await findPlaces(search.trim());
      const geo = found.filter((p) => p.latitude !== null && p.longitude !== null);
      setPlaces(geo);
      if (geo.length > 0) {
        const lats = geo.map((p) => p.latitude!);
        const lngs = geo.map((p) => p.longitude!);
        setBounds([
          [Math.min(...lats), Math.min(...lngs)],
          [Math.max(...lats), Math.max(...lngs)],
        ]);
      } else {
        setBounds(null);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load map data.');
    }
  }, []);

  React.useEffect(() => {
    // Debounced so typing filters without hammering the API.
    const timer = setTimeout(() => {
      void load(query);
    }, query.length > 0 ? 350 : 0);
    return () => clearTimeout(timer);
  }, [query, load]);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter markers by name…"
          className="h-9 w-full max-w-xs rounded-md border border-border bg-surface-2 px-3 text-sm text-fg placeholder:text-fg-subtle focus:outline-none focus:ring-1 focus:ring-accent"
          aria-label="Filter map markers"
        />
        {places && <Badge>{places.length} places with coordinates</Badge>}
      </div>

      {error ? (
        <Card className="border-warning/40 bg-warning-soft p-4 text-sm text-warning">
          <p className="font-medium">Map data unavailable</p>
          <p className="mt-1 text-fg-muted">{error}</p>
        </Card>
      ) : places === null ? (
        <Skeleton className="h-[420px] w-full" />
      ) : (
        <div className="overflow-hidden rounded-2xl border-4 border-white shadow-[0_10px_28px_rgba(80,50,30,0.18)]">
          <MapContainer
            center={THAILAND_CENTER}
            zoom={DEFAULT_ZOOM}
            scrollWheelZoom
            style={{ height: 420, width: '100%' }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <FlyToBounds bounds={bounds} />
            {places.map((place) =>
              place.latitude !== null && place.longitude !== null ? (
                <Marker
                  key={place.id}
                  position={[place.latitude, place.longitude]}
                  icon={L.divIcon({
                    className: 'siamatlas-marker',
                    html: '<span style="display:block;width:12px;height:12px;border-radius:50%;background:#ee6a4b;border:2px solid #fff;box-shadow:0 2px 5px rgba(60,30,20,.45)"></span>',
                    iconSize: [12, 12],
                    iconAnchor: [6, 6],
                  })}
                >
                  <Popup>
                    <div style={{ minWidth: 160 }}>
                      <strong>{place.nameTh}</strong>
                      {place.nameEn && <div style={{ fontSize: 12, opacity: 0.75 }}>{place.nameEn}</div>}
                      <div style={{ marginTop: 6 }}>
                        <Link href={`/places/${place.slug}`} style={{ color: '#a8341a' }}>
                          Open place page →
                        </Link>
                      </div>
                    </div>
                  </Popup>
                </Marker>
              ) : null,
            )}
          </MapContainer>
        </div>
      )}

      <p className="text-xs text-fg-subtle">
        แผนที่พื้นฐาน © OpenStreetMap contributors (เรียงโทนให้เข้ากับโลกของหน้า) · ตำแหน่งทุกจุดมาจากบันทึกต้นทางที่ตรวจแล้ว
        — สถานที่ที่ไม่มีพิกัดค้นได้ในหน้าสำรวจ แต่ไม่ปักบนแผนที่นี้
      </p>
    </div>
  );
}
