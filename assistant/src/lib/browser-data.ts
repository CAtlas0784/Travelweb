/**
 * GitHub Pages build only: downloads the data files the server would have read
 * from disk and hands them to the same stores, so search, recommendations,
 * stays and the trip planner run unchanged in the visitor's browser.
 */

import { setPlacesSnapshot } from '@/lib/data-sources/store';
import { setStays } from '@/lib/data-sources/stays-store';
import type { PlacesSnapshot, StayRecord } from '@/lib/data-sources/types';
import { sitePath } from '@/lib/site';

/** One download per visit, shared by every caller; a failed one can be retried. */
function once(load: () => Promise<void>): () => Promise<void> {
  let pending: Promise<void> | null = null;
  return () =>
    (pending ??= load().catch((error: unknown) => {
      pending = null;
      throw error;
    }));
}

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(sitePath(path));
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return (await response.json()) as T;
}

export const loadPlaces = once(async () => {
  setPlacesSnapshot(await getJson<PlacesSnapshot>('/data/places.json'));
});
export const loadStays = once(async () => {
  setStays((await getJson<{ stays: StayRecord[] }>('/data/stays.json')).stays);
});
export const loadPlacesAndStays = async (): Promise<void> => {
  await Promise.all([loadPlaces(), loadStays()]);
};
