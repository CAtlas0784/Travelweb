'use client';

/**
 * The Chart of Siam — the homepage's entire first viewport is a working
 * nautical-style chart of Thailand drawn from real data:
 * - landmass: Natural Earth 50m outline (public domain), jade on indigo
 * - markers: one per place record at its REAL coordinates (linked)
 * - graticule: degree lines every 2° with real tick labels
 * - labels: the most complete records carry their names on the chart
 *
 * 2.5D depth: pointer parallax moves the sea, graticule, and land layers at
 * different rates (transform-only, rAF-throttled, disabled for touch and
 * reduced-motion). No basemap tiles, no API keys — the chart is drawn.
 */

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  THAILAND_BOUNDS,
  THAILAND_PATH,
  pixelsToKm,
  projectPoint,
} from '@/lib/geo/thailand';
import { prefersReducedMotion } from '@/components/motion/motion';
import { useClouds } from '@/components/motion/cloud-transition';

interface ChartPlace {
  id: string;
  slug: string;
  nameTh: string;
  latitude: number | null;
  longitude: number | null;
}

// Chart geometry: the projection's 1000x980 space placed into a 1440x820
// chart canvas, pushed right so the docked control panel owns the left edge.
const MAX_MARKERS = 120; // performance cap for the marker constellation
const CHART_W = 1440;
const CHART_H = 820;
const GROUP_SCALE = 0.75;
const GROUP_TX = 470;
const GROUP_TY = 36;
const SCALE_BAR_PX = 106; // bar 100px + endcap 6px
const SCALE_KM = pixelsToKm(SCALE_BAR_PX);

/** 2.5D depth rates: far layers drift least, the land layer glides most. */
const PARALLAX = { sea: 7, graticule: 4, land: 16 } as const;

function chartProject(lng: number, lat: number): { x: number; y: number } {
  const p = projectPoint(lng, lat);
  return { x: GROUP_TX + p.x * GROUP_SCALE, y: GROUP_TY + p.y * GROUP_SCALE };
}

export function HeroMap() {
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const router = useRouter();
  const clouds = useClouds();
  const flying = React.useRef(false);
  const frame = React.useRef(0);
  const [places, setPlaces] = React.useState<ChartPlace[] | null>(null);
  const [failed, setFailed] = React.useState(false);

  // 2.5D pointer parallax: writes transform-only CSS variables on the root.
  React.useEffect(() => {
    const el = rootRef.current;
    if (!el || prefersReducedMotion()) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;

    const apply = (px: number, py: number) => {
      const rect = el.getBoundingClientRect();
      const nx = (px - rect.left) / rect.width - 0.5;
      const ny = (py - rect.top) / rect.height - 0.5;
      el.style.setProperty('--sea-dx', `${(-nx * PARALLAX.sea).toFixed(1)}px`);
      el.style.setProperty('--sea-dy', `${(-ny * PARALLAX.sea).toFixed(1)}px`);
      el.style.setProperty('--grat-dx', `${(-nx * PARALLAX.graticule).toFixed(1)}px`);
      el.style.setProperty('--grat-dy', `${(-ny * PARALLAX.graticule).toFixed(1)}px`);
      el.style.setProperty('--land-dx', `${(nx * PARALLAX.land).toFixed(1)}px`);
      el.style.setProperty('--land-dy', `${(ny * PARALLAX.land).toFixed(1)}px`);
    };
    const onMove = (event: PointerEvent) => {
      if (frame.current || flying.current) return;
      const { clientX, clientY } = event;
      frame.current = requestAnimationFrame(() => {
        frame.current = 0;
        if (!flying.current) apply(clientX, clientY);
      });
    };
    const onLeave = () => {
      if (frame.current) cancelAnimationFrame(frame.current);
      frame.current = 0;
      el.style.setProperty('--sea-dx', '0px');
      el.style.setProperty('--sea-dy', '0px');
      el.style.setProperty('--grat-dx', '0px');
      el.style.setProperty('--grat-dy', '0px');
      el.style.setProperty('--land-dx', '0px');
      el.style.setProperty('--land-dy', '0px');
    };

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      if (frame.current) cancelAnimationFrame(frame.current);
    };
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch('/api/places?pageSize=48&sort=relevance').then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      }),
      fetch('/api/places?pageSize=48&sort=newest').then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      }),
    ])
      .then(([a, b]: Array<{ places: ChartPlace[] }>) => {
        if (cancelled) return;
        const seen = new Set<string>();
        const merged: ChartPlace[] = [];
        for (const list of [a.places, b.places]) {
          for (const p of list) {
            if (p.latitude !== null && p.longitude !== null && !seen.has(p.id)) {
              seen.add(p.id);
              merged.push(p);
            }
          }
        }
        setPlaces(merged.slice(0, MAX_MARKERS));
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  /**
   * 2.5D zoom-fly: the WHOLE chart dives toward the clicked marker's on-screen
   * position (computed through the slice projection), then navigates. One
   * coherent camera move — nothing inside the chart moves independently.
   */
  function flyToPlace(event: React.MouseEvent, place: ChartPlace): void {
    if (prefersReducedMotion() || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    if (flying.current) return;
    const root = rootRef.current;
    const svg = root?.querySelector('svg');
    if (!root || !svg || place.latitude === null || place.longitude === null) {
      router.push(`/places/${place.slug}`);
      return;
    }
    flying.current = true;
    clouds.flyThrough();
    svg.style.pointerEvents = 'none';

    const rect = root.getBoundingClientRect();
    const contentScale = Math.max(rect.width / CHART_W, rect.height / CHART_H);
    const offsetX = (rect.width - CHART_W * contentScale) / 2;
    const offsetY = (rect.height - CHART_H * contentScale) / 2;
    const p = chartProject(place.longitude, place.latitude);
    const screenX = offsetX + p.x * contentScale;
    const screenY = offsetY + p.y * contentScale;

    svg.style.transformOrigin = `${screenX.toFixed(1)}px ${screenY.toFixed(1)}px`;
    svg.style.transition = 'transform .55s cubic-bezier(.4,0,.2,1), opacity .38s ease .17s';
    svg.style.transform = 'scale(9)';
    svg.style.opacity = '0.08';
    window.setTimeout(() => {
      router.push(`/places/${place.slug}`);
      flying.current = false;
    }, 520);
  }

  const latTicks: Array<{ y: number; label: string }> = [];
  for (let lat = Math.ceil(THAILAND_BOUNDS.minLat / 2) * 2; lat <= THAILAND_BOUNDS.maxLat; lat += 2) {
    const p = chartProject(101, lat);
    latTicks.push({ y: p.y, label: `${lat}°N` });
  }
  const lngTicks: Array<{ x: number; label: string }> = [];
  for (let lng = Math.ceil(THAILAND_BOUNDS.minLng / 2) * 2; lng <= THAILAND_BOUNDS.maxLng; lng += 2) {
    const p = chartProject(lng, 15);
    lngTicks.push({ x: p.x, label: `${lng}°E` });
  }

  const labeled = (places ?? []).slice(0, 6);

  return (
    <div ref={rootRef} className="chart-layers h-full w-full">
      <svg
        viewBox={`0 0 ${CHART_W} ${CHART_H}`}
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full animate-map-in"
        role="img"
        aria-label="แผนที่เดินเรือประเทศไทย ประดับจุดสถานที่ที่ตรวจแล้วทุกจุดใช้พิกัดจริง"
      >
        <defs>
          <pattern id="chart-waves" width="46" height="26" patternUnits="userSpaceOnUse">
            <path
              d="M0,13 Q11,6 23,13 T46,13"
              fill="none"
              stroke="rgba(127,209,232,.07)"
              strokeWidth="1.4"
            />
          </pattern>
        </defs>

        {/* far layer: sea texture drifts least */}
        <g
          className="will-change-transform"
          style={{ transform: 'translate(var(--sea-dx,0px), var(--sea-dy,0px))' }}
        >
          <rect width={CHART_W} height={CHART_H} fill="url(#chart-waves)" />
        </g>

        {/* mid layer: graticule rulers stay put (they are the fixed frame) */}
        <g stroke="rgba(127,209,232,.12)" strokeWidth="1">
          {lngTicks.map((t) => (
            <line key={`lng${t.label}`} x1={t.x} y1={0} x2={t.x} y2={CHART_H} />
          ))}
          {latTicks.map((t) => (
            <line key={`lat${t.label}`} x1={0} y1={t.y} x2={CHART_W} y2={t.y} />
          ))}
        </g>
        <g fontSize="13" fill="#5e7ba6" fontFamily="Consolas, monospace">
          {latTicks.map((t) => (
            <text key={`latl${t.label}`} x={CHART_W - 10} y={t.y - 6} textAnchor="end">
              {t.label}
            </text>
          ))}
          {lngTicks.map((t) => (
            <text key={`lngl${t.label}`} x={t.x + 6} y={CHART_H - 12}>
              {t.label}
            </text>
          ))}
        </g>

        {/* near layer: landmass + markers glide with the pointer */}
        <g
          className="will-change-transform"
          style={{ transform: 'translate(var(--land-dx,0px), var(--land-dy,0px))' }}
        >
          <g transform={`translate(${GROUP_TX},${GROUP_TY}) scale(${GROUP_SCALE})`}>
            <path
              d={THAILAND_PATH}
              fill="#2ec4a0"
              stroke="#ffa033"
              strokeWidth="5"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={THAILAND_PATH}
              fill="none"
              stroke="rgba(127,209,232,.5)"
              strokeWidth="1.5"
              vectorEffect="non-scaling-stroke"
              transform="translate(6,8)"
            />
            {places?.map((place, index) => {
              const p = projectPoint(place.longitude!, place.latitude!);
              const isLabeled = labeled.some((l) => l.id === place.id);
              return (
                <Link
                key={place.id}
                href={`/places/${place.slug}`}
                className="group cursor-pointer"
                onClick={(event) => flyToPlace(event, place)}
              >
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isLabeled ? 9 : 6}
                    className="animate-marker-drop transition-[r] duration-200 group-hover:r-[11] group-focus-visible:r-[11]"
                    fill={index % 6 === 5 ? '#7fd1e8' : '#ffa033'}
                    stroke="#0d1830"
                    strokeWidth="2.5"
                    vectorEffect="non-scaling-stroke"
                    style={{
                      animationDelay: `${Math.min(index, 80) * 24}ms`,
                      filter: 'drop-shadow(0 0 6px rgba(255,160,51,.5))',
                    }}
                  >
                    <title>{place.nameTh}</title>
                  </circle>
                </Link>
              );
            })}
          </g>

          {/* place-name labels in chart space (truncated, clip-safe) */}
          {labeled.map((place) => {
            const p = chartProject(place.longitude!, place.latitude!);
            if (p.x < 540 || p.x > CHART_W - 260) return null;
            const label = place.nameTh.length > 18 ? `${place.nameTh.slice(0, 17)}…` : place.nameTh;
            return (
              <text
                key={`label-${place.id}`}
                x={p.x + 14}
                y={p.y + 5}
                fontSize="13"
                fontWeight="600"
                fill="#f2f5fb"
                style={{ paintOrder: 'stroke', stroke: 'rgba(13,24,48,.85)', strokeWidth: 3 }}
              >
                {label}
              </text>
            );
          })}
        </g>

        {/* chart furniture: fixed frame elements */}
        <g transform={`translate(${CHART_W - 70},${86})`} opacity="0.92">
          <circle r="30" fill="none" stroke="rgba(127,209,232,.4)" strokeWidth="1.5" />
          <path d="M0,-26 L5,0 L0,26 L-5,0 Z" fill="#ffa033" />
          <path d="M-26,0 L0,-5 L26,0 L0,5 Z" fill="rgba(127,209,232,.55)" />
          <text x="-4" y="-32" fontSize="10" fill="#9db4d6" fontFamily="Consolas, monospace">
            N
          </text>
        </g>
        <g transform={`translate(${CHART_W - 210},${CHART_H - 34})`} fontSize="11" fill="#9db4d6" fontFamily="Consolas, monospace">
          <rect width="100" height="3" fill="#9db4d6" />
          <rect x="100" width="6" height="3" fill="#9db4d6" />
          <text y="-4">{`0 ··· ${SCALE_KM} km (ประมาณ)`}</text>
        </g>

        {failed && (
          <g>
            <rect x={CHART_W / 2 - 220} y={CHART_H / 2 - 24} width="440" height="48" rx="8" fill="rgba(13,24,48,.9)" />
            <text
              x={CHART_W / 2}
              y={CHART_H / 2 + 6}
              textAnchor="middle"
              fontSize="15"
              fill="#a9bdd9"
              fontFamily="Leelawadee UI, sans-serif"
            >
              แผนที่จะพร้อมใช้เมื่อโหลดข้อมูลสำเร็จ — ลองรีเฟรชภายหลัง
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
