'use client';

/**
 * Homepage discovery map: a real, pannable map of Thailand (OpenStreetMap,
 * or Esri satellite on request) with round photo pins for places that have a
 * real photo. Hover/tap a pin for a preview card; region buttons fly the map
 * to that part of the country. No decorative chart, no invented markers:
 * every pin sits at the record's own coordinates.
 */

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { THAILAND_CENTER } from '@/lib/geo/thailand';
import {
  ESRI_ATTRIBUTION,
  ESRI_IMAGERY_URL,
  OSM_ATTRIBUTION,
  OSM_TILE_URL,
} from '@/lib/geo/basemaps';
import { prefersReducedMotion } from '@/components/motion/motion';
import { useClouds } from '@/components/motion/cloud-transition';

interface FeaturedPlace {
  id: string;
  slug: string;
  nameTh: string;
  latitude: number | null;
  longitude: number | null;
  imageUrl: string | null;
  provinceName: string | null;
  blurb: string;
}

const REGIONS: Array<{ label: string; center: [number, number]; zoom: number }> = [
  { label: 'ภาคเหนือ', center: [18.8, 99.4], zoom: 8 },
  { label: 'อีสาน', center: [16.3, 103.2], zoom: 7 },
  { label: 'ภาคกลาง', center: [14.6, 100.5], zoom: 8 },
  { label: 'ตะวันออก', center: [13.1, 101.7], zoom: 8 },
  { label: 'ตะวันตก', center: [14.9, 99.2], zoom: 8 },
  { label: 'ภาคใต้', center: [8.6, 99.5], zoom: 7 },
];

/** Round photo pin; the active one is larger with an orange ring. */
function pinIcon(place: FeaturedPlace, active: boolean): L.DivIcon {
  const size = active ? 58 : 42;
  const ring = active ? '#ffa010' : '#ffffff';
  const image = place.imageUrl
    ? `background-image:url('${encodeURI(place.imageUrl).replace(/'/g, '%27')}');background-size:cover;background-position:center;`
    : 'background:#ee6a4b;';
  return L.divIcon({
    className: 'siamatlas-marker',
    html:
      `<span style="display:block;width:${size}px;height:${size}px;border-radius:50%;${image}` +
      `border:4px solid ${ring};box-shadow:0 4px 10px rgba(60,30,20,.45);box-sizing:border-box"></span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

/** Lets the page scroll normally until the user clicks into the map. */
function WheelOnFocus() {
  const map = useMap();
  React.useEffect(() => {
    map.scrollWheelZoom.disable();
    const enable = () => map.scrollWheelZoom.enable();
    const disable = () => map.scrollWheelZoom.disable();
    map.on('click', enable);
    map.getContainer().addEventListener('mouseleave', disable);
    return () => {
      map.off('click', enable);
      map.getContainer().removeEventListener('mouseleave', disable);
    };
  }, [map]);
  return null;
}

function MapBridge({ onReady }: { onReady: (map: L.Map) => void }) {
  const map = useMap();
  React.useEffect(() => onReady(map), [map, onReady]);
  return null;
}

/**
 * Keeps pins from stacking: places are taken in rank order and one is shown
 * only when it sits at least `minGap` px from every pin already shown. Zooming
 * in therefore reveals more places. Runs on load, zoom and pan.
 */
function Declutter({
  places,
  onChange,
}: {
  places: FeaturedPlace[];
  onChange: (ids: Set<string>) => void;
}) {
  const map = useMap();
  React.useEffect(() => {
    const MIN_GAP = 52;
    const compute = () => {
      const kept: L.Point[] = [];
      const ids = new Set<string>();
      for (const place of places) {
        const point = map.latLngToContainerPoint([place.latitude as number, place.longitude as number]);
        if (kept.every((k) => k.distanceTo(point) >= MIN_GAP)) {
          kept.push(point);
          ids.add(place.id);
        }
      }
      onChange(ids);
    };
    compute();
    map.on('zoomend moveend', compute);
    return () => {
      map.off('zoomend moveend', compute);
    };
  }, [map, places, onChange]);
  return null;
}

export function HeroMap() {
  const router = useRouter();
  const clouds = useClouds();
  const mapRef = React.useRef<L.Map | null>(null);
  const iconCache = React.useRef(new Map<string, L.DivIcon>());
  const [places, setPlaces] = React.useState<FeaturedPlace[] | null>(null);
  const [active, setActive] = React.useState<FeaturedPlace | null>(null);
  const [satellite, setSatellite] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const [shown, setShown] = React.useState<Set<string> | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    fetch('/api/featured')
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<{ places: FeaturedPlace[] }>;
      })
      .then((body) => {
        if (cancelled) return;
        const usable = body.places.filter((p) => p.latitude !== null && p.longitude !== null);
        setPlaces(usable);
        setActive(usable[0] ?? null);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleReady = React.useCallback((map: L.Map) => {
    mapRef.current = map;
  }, []);

  function iconFor(place: FeaturedPlace, isActive: boolean): L.DivIcon {
    const key = `${place.id}:${isActive ? 1 : 0}`;
    let icon = iconCache.current.get(key);
    if (!icon) {
      icon = pinIcon(place, isActive);
      iconCache.current.set(key, icon);
    }
    return icon;
  }

  function openPlace(event: React.MouseEvent, place: FeaturedPlace): void {
    if (prefersReducedMotion() || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    clouds.flyThrough();
    window.setTimeout(() => router.push(`/places/${place.slug}`), 450);
  }

  function flyToRegion(region: (typeof REGIONS)[number]): void {
    mapRef.current?.flyTo(region.center, region.zoom, { duration: prefersReducedMotion() ? 0 : 1.1 });
  }

  return (
    <div className="relative h-full w-full">
      <MapContainer
        center={[THAILAND_CENTER.lat, THAILAND_CENTER.lng]}
        zoom={6}
        minZoom={5}
        maxZoom={18}
        zoomControl={false}
        className="h-full w-full"
      >
        <MapBridge onReady={handleReady} />
        <WheelOnFocus />
        {places && <Declutter places={places} onChange={setShown} />}
        {satellite ? (
          <TileLayer key="sat" attribution={ESRI_ATTRIBUTION} url={ESRI_IMAGERY_URL} maxNativeZoom={18} maxZoom={19} />
        ) : (
          <TileLayer key="osm" attribution={OSM_ATTRIBUTION} url={OSM_TILE_URL} maxZoom={19} />
        )}
        {places?.map((place) => {
          const isActive = active?.id === place.id;
          if (!isActive && shown && !shown.has(place.id)) return null;
          return (
            <Marker
              key={place.id}
              position={[place.latitude as number, place.longitude as number]}
              icon={iconFor(place, isActive)}
              zIndexOffset={isActive ? 1000 : 0}
              eventHandlers={{
                click: () => setActive(place),
                mouseover: () => setActive(place),
              }}
              title={place.nameTh}
            />
          );
        })}
      </MapContainer>

      {/* region shortcuts */}
      <div className="absolute left-3 top-3 z-[500] flex max-w-[calc(100%-11rem)] flex-wrap gap-1.5">
        {REGIONS.map((region) => (
          <button
            key={region.label}
            type="button"
            onClick={() => flyToRegion(region)}
            className="press rounded-full bg-white px-3 py-1 font-display text-[12.5px] font-semibold text-fg shadow-[0_2px_6px_rgba(60,40,30,0.3)] hover:bg-orange-soft"
          >
            {region.label}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={() => setSatellite((s) => !s)}
        className="pill-button absolute right-3 top-3 z-[500] px-4 py-1.5 text-[13px]"
      >
        {satellite ? 'แผนที่ปกติ' : 'ภาพดาวเทียม'}
      </button>

      {/* preview of the selected place */}
      {active && (
        <div className="absolute bottom-6 left-3 right-3 z-[500] flex max-w-md gap-3 rounded-2xl bg-white p-2.5 shadow-[0_10px_26px_rgba(80,50,30,0.35)] sm:right-auto">
          {active.imageUrl && (
            <img
              src={active.imageUrl}
              alt={active.nameTh}
              className="h-20 w-24 shrink-0 rounded-xl object-cover"
            />
          )}
          <div className="min-w-0 py-0.5">
            <p className="truncate font-display text-[15px] font-bold text-fg">{active.nameTh}</p>
            {active.provinceName && (
              <p className="text-[12px] font-medium text-jade">{active.provinceName}</p>
            )}
            <p className="mt-0.5 line-clamp-2 text-[12.5px] leading-snug text-fg-muted">{active.blurb}</p>
            <Link
              href={`/places/${active.slug}`}
              onClick={(event) => openPlace(event, active)}
              className="pill-button press mt-1.5 px-3.5 py-1 text-[12.5px]"
            >
              ดูที่เที่ยวนี้ →
            </Link>
          </div>
        </div>
      )}

      {failed && (
        <div className="pointer-events-none absolute inset-0 z-[500] flex items-center justify-center">
          <span className="rounded-full bg-white/95 px-4 py-2 text-sm text-fg-muted shadow">
            โหลดที่เที่ยวแนะนำไม่สำเร็จ — แผนที่ยังใช้งานได้ ลองรีเฟรชภายหลัง
          </span>
        </div>
      )}
    </div>
  );
}
