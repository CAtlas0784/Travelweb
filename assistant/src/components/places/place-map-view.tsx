'use client';

/**
 * Client-only mount for the detail-page map: Leaflet must never run during
 * SSR. The map opens already zoomed to the place — the arrival point of the
 * homepage's zoom-fly transition.
 */

import nextDynamic from 'next/dynamic';
import { PlaceCardSkeleton } from '@/components/places/place-card';

const PlaceMap = nextDynamic(
  () => import('@/components/places/place-map').then((m) => ({ default: m.PlaceMap })),
  {
    ssr: false,
    loading: () => <div className="h-full w-full animate-pulse bg-surface-2" aria-label="กำลังโหลดแผนที่" />,
  },
);

export function PlaceMapView(props: React.ComponentProps<typeof PlaceMap>) {
  return <PlaceMap {...props} />;
}

void PlaceCardSkeleton;
