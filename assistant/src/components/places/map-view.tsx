'use client';

/**
 * Client-only mount point for the Leaflet map: leaflet touches `window` at
 * import time, so the map component must never run during SSR/prerender.
 */

import nextDynamic from 'next/dynamic';

const MapDiscovery = nextDynamic(
  () => import('@/components/places/map-discovery').then((m) => ({ default: m.MapDiscovery })),
  {
    ssr: false,
    loading: () => (
      <div className="h-[420px] w-full animate-pulse rounded-lg bg-surface-3" aria-label="Loading map" />
    ),
  },
);

export function MapView() {
  return <MapDiscovery />;
}
