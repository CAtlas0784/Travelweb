'use client';

/**
 * The homepage's single light: a self-drawn gold map of Thailand on lacquer.
 * Markers sit at REAL coordinates (projected from /api/places) and link to
 * their place pages. No basemap tiles, no API keys — the manuscript-map
 * world made functional. One authored motion: markers drop in, staggered.
 */

import * as React from 'react';
import Link from 'next/link';
import {
  THAILAND_ATTRIBUTION,
  THAILAND_BOUNDS,
  THAILAND_PATH,
  THAILAND_VIEWBOX,
  projectPoint,
} from '@/lib/geo/thailand';

interface HeroPlace {
  id: string;
  slug: string;
  nameTh: string;
  latitude: number | null;
  longitude: number | null;
}

export function HeroMap() {
  const [places, setPlaces] = React.useState<HeroPlace[] | null>(null);
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    // Two slices of the real dataset (the API clamps pageSize at 48) so the
    // hero reads as a populated constellation, not a sparse sample.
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
      .then(([a, b]: Array<{ places: HeroPlace[] }>) => {
        if (cancelled) return;
        const seen = new Set<string>();
        const merged: HeroPlace[] = [];
        for (const list of [a.places, b.places]) {
          for (const p of list) {
            if (p.latitude !== null && p.longitude !== null && !seen.has(p.id)) {
              seen.add(p.id);
              merged.push(p);
            }
          }
        }
        setPlaces(merged.slice(0, 110));
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const graticule: React.ReactNode[] = [];
  for (let lng = Math.ceil(THAILAND_BOUNDS.minLng / 5) * 5; lng < THAILAND_BOUNDS.maxLng; lng += 5) {
    const from = projectPoint(lng, THAILAND_BOUNDS.maxLat);
    const to = projectPoint(lng, THAILAND_BOUNDS.minLat);
    graticule.push(
      <line key={`v${lng}`} x1={from.x} y1={from.y} x2={to.x} y2={to.y} />,
    );
  }
  for (let lat = Math.ceil(THAILAND_BOUNDS.minLat / 5) * 5; lat < THAILAND_BOUNDS.maxLat; lat += 5) {
    const from = projectPoint(THAILAND_BOUNDS.minLng, lat);
    const to = projectPoint(THAILAND_BOUNDS.maxLng, lat);
    graticule.push(
      <line key={`h${lat}`} x1={from.x} y1={from.y} x2={to.x} y2={to.y} />,
    );
  }

  return (
    <div className="relative h-full w-full">
      <svg
        viewBox={THAILAND_VIEWBOX}
        className="h-full w-full"
        role="img"
        aria-label="แผนที่ประเทศไทยประดับด้วยสถานที่ที่ตรวจแล้ว — เลือกจุดเพื่อเปิดหน้าสถานที่"
      >
        <g stroke="rgba(201,162,39,.10)" strokeWidth="1">
          {graticule}
        </g>
        <path
          d={THAILAND_PATH}
          fill="rgba(143,43,34,.16)"
          stroke="#c9a227"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {places?.map((place, index) => {
          const p = projectPoint(place.longitude!, place.latitude!);
          return (
            <g key={place.id}>
              <Link href={`/places/${place.slug}`} className="group">
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="16"
                  className="pointer-events-none fill-accent-soft opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                />
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="8"
                  className="animate-marker-drop cursor-pointer fill-[#e0b754] stroke-[#171310] [stroke-width:3] transition-[r] duration-200 group-hover:r-[12] group-focus-visible:r-[12]"
                  style={{
                    animationDelay: `${Math.min(index, 60) * 40}ms`,
                    filter: 'drop-shadow(0 0 8px rgba(224,183,84,.55))',
                  }}
                >
                  <title>{place.nameTh}</title>
                </circle>
              </Link>
            </g>
          );
        })}
      </svg>

      {failed && (
        <div className="absolute inset-0 z-10 flex items-center justify-center">
          <span className="text-sm text-fg-muted">แผนที่จะพร้อมใช้เมื่อโหลดข้อมูลสำเร็จ — ลองรีเฟรชภายหลัง</span>
        </div>
      )}

      <p className="absolute bottom-2 left-3 z-10 text-[10px] leading-none text-fg-subtle/80">
        {THAILAND_ATTRIBUTION} · ตำแหน่งจากข้อมูลจริงของแต่ละรายการ
      </p>
    </div>
  );
}
