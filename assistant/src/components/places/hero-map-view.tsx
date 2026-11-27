'use client';

/**
 * Client-only mount for the hero map: Leaflet must never run during SSR.
 */

import nextDynamic from 'next/dynamic';

const HeroMap = nextDynamic(
  () => import('@/components/places/hero-map').then((m) => ({ default: m.HeroMap })),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full animate-pulse bg-surface-2" aria-label="กำลังโหลดแผนที่" />
    ),
  },
);

export function HeroMapView() {
  return <HeroMap />;
}
