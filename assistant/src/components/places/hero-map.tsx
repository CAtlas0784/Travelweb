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
import { thumb } from '@/lib/images';
import { prefersReducedMotion } from '@/components/motion/motion';
import { useClouds } from '@/components/motion/cloud-transition';
import { STATIC_SITE, sitePath } from '@/lib/site';

interface MapPlace {
  slug: string;
  nameTh: string;
  lat: number;
  lng: number;
  img: string | null;
  provinceName: string | null;
}

const REGIONS: Array<{ label: string; center: [number, number]; zoom: number }> = [
  { label: 'ภาคเหนือ', center: [18.8, 99.4], zoom: 8 },
  { label: 'อีสาน', center: [16.3, 103.2], zoom: 7 },
  { label: 'ภาคกลาง', center: [14.6, 100.5], zoom: 8 },
  { label: 'ตะวันออก', center: [13.1, 101.7], zoom: 8 },
  { label: 'ตะวันตก', center: [14.9, 99.2], zoom: 8 },
  { label: 'ภาคใต้', center: [8.6, 99.5], zoom: 7 },
];

/**
 * Photo pin (round, white ring; orange ring when active) for places with a
 * photo, small coral dot for the rest. The coral fill shows through if a photo
 * fails to load, so a pin is never an empty white circle.
 */
function pinIcon(place: MapPlace, active: boolean): L.DivIcon {
  const hasPhoto = place.img !== null;
  const size = hasPhoto ? (active ? 58 : 42) : active ? 24 : 15;
  const ring = active ? '#ffa010' : '#ffffff';
  const border = hasPhoto ? 4 : 3;
  const image = place.img
    ? `background-image:url('${cssUrl(thumb(place.img, 120))}');background-size:cover;background-position:center;`
    : '';
  return L.divIcon({
    className: 'siamatlas-marker',
    html:
      `<span style="display:block;width:${size}px;height:${size}px;border-radius:50%;background-color:#ee6a4b;${image}` +
      `border:${border}px solid ${ring};box-shadow:0 3px 8px rgba(60,30,20,.45);box-sizing:border-box"></span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

/**
 * Snapshot URLs are already percent-encoded; encoding them again turns %2C into
 * %252C and the photo 404s. Only the quotes that would end the CSS string (or
 * the HTML attribute around it) still need escaping.
 */
function cssUrl(url: string): string {
  return url.replace(/'/g, '%27').replace(/"/g, '%22');
}

const iconCache = new Map<string, L.DivIcon>();
function iconFor(place: MapPlace, isActive: boolean): L.DivIcon {
  const key = `${place.slug}:${isActive ? 1 : 0}`;
  let icon = iconCache.get(key);
  if (!icon) {
    icon = pinIcon(place, isActive);
    iconCache.set(key, icon);
  }
  return icon;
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

const PHOTO_GAP = 54; // px between photo pins
const DOT_GAP = 22; // px between plain dots
const MAX_SHOWN = 450; // DOM markers on screen at once

/**
 * Chooses which places get a pin at the current view. Places arrive best-first
 * (photo, long description...) and are kept when they sit far enough from the
 * pins already kept, so the map shows the best places first and zooming in
 * (more pixels between neighbours) shows more of them. Only places inside the
 * visible area are considered. Runs on load, zoom and pan.
 */
function Declutter({
  places,
  onChange,
}: {
  places: MapPlace[];
  onChange: (slugs: Set<string>) => void;
}) {
  const map = useMap();
  React.useEffect(() => {
    const compute = () => {
      const bounds = map.getBounds().pad(0.1);
      const kept: Array<{ x: number; y: number; gap: number }> = [];
      const slugs = new Set<string>();
      for (const place of places) {
        if (slugs.size >= MAX_SHOWN) break;
        if (!bounds.contains([place.lat, place.lng])) continue;
        const point = map.latLngToContainerPoint([place.lat, place.lng]);
        const gap = place.img ? PHOTO_GAP : DOT_GAP;
        let free = true;
        for (const k of kept) {
          const need = (gap + k.gap) / 2;
          if (Math.abs(k.x - point.x) < need && Math.abs(k.y - point.y) < need && Math.hypot(k.x - point.x, k.y - point.y) < need) {
            free = false;
            break;
          }
        }
        if (free) {
          kept.push({ x: point.x, y: point.y, gap });
          slugs.add(place.slug);
        }
      }
      onChange(slugs);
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
  const [places, setPlaces] = React.useState<MapPlace[] | null>(null);
  const [active, setActive] = React.useState<MapPlace | null>(null);
  const [satellite, setSatellite] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const [shown, setShown] = React.useState<Set<string> | null>(null);
  const [blurb, setBlurb] = React.useState<{ slug: string; text: string } | null>(null);

  // The short text is fetched only for the pin being looked at (after a brief
  // pause, so sweeping the mouse across pins does not fire a request each).
  const activeSlug = active?.slug;
  React.useEffect(() => {
    if (!activeSlug) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      fetch(sitePath(STATIC_SITE ? `/data/blurbs/${activeSlug}.json` : `/api/places/${encodeURIComponent(activeSlug)}`), { signal: controller.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          const text: string = (d?.wikipedia?.extract ?? d?.descriptionTh ?? d?.descriptionEn ?? '').trim();
          setBlurb({ slug: activeSlug, text: text.length > 130 ? `${text.slice(0, 130)}…` : text });
        })
        .catch(() => {});
    }, 200);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [activeSlug]);

  React.useEffect(() => {
    let cancelled = false;
    fetch(sitePath(STATIC_SITE ? '/data/map-points.json' : '/api/map-points'))
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<{ points: MapPlace[] }>;
      })
      .then((body) => {
        if (cancelled) return;
        setPlaces(body.points);
        setActive(body.points.find((p) => p.img) ?? body.points[0] ?? null);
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

  function openPlace(event: React.MouseEvent, place: MapPlace): void {
    if (prefersReducedMotion() || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    clouds.flyThrough();
    window.setTimeout(() => router.push(`/places/${place.slug}`), 450);
  }

  function flyToRegion(region: (typeof REGIONS)[number]): void {
    mapRef.current?.flyTo(region.center, region.zoom, { duration: prefersReducedMotion() ? 0 : 1.1 });
  }

  return (
    <div className="relative isolate h-full w-full">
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
          const isActive = active?.slug === place.slug;
          if (!shown || (!isActive && !shown.has(place.slug))) return null;
          return (
            <Marker
              key={place.slug}
              position={[place.lat, place.lng]}
              icon={iconFor(place, isActive)}
              zIndexOffset={isActive ? 1000 : place.img ? 100 : 0}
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
          {active.img && (
            <img
              src={thumb(active.img, 250)}
              alt={active.nameTh}
              className="h-20 w-24 shrink-0 rounded-xl object-cover"
            />
          )}
          <div className="min-w-0 py-0.5">
            <p className="truncate font-display text-[15px] font-bold text-fg">{active.nameTh}</p>
            {active.provinceName && (
              <p className="text-[12px] font-medium text-jade">{active.provinceName}</p>
            )}
            {blurb?.slug === active.slug && blurb.text && (
              <p className="mt-0.5 line-clamp-2 text-[12.5px] leading-snug text-fg-muted">{blurb.text}</p>
            )}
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
