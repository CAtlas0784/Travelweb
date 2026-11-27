import type { Metadata } from 'next';
import { MapView } from '@/components/places/map-view';

export const metadata: Metadata = {
  title: 'Map discovery',
  description: 'Explore verified places on an interactive map of Thailand.',
};

export default function MapPage() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-semibold">Map discovery</h1>
      <p className="mb-6 mt-1 text-sm text-fg-muted">
        Pins are rendered only for records with coordinates from verified sources.
      </p>
      <MapView />
    </div>
  );
}
