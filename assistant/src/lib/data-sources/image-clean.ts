/**
 * Removes photos that cannot be trusted because the same file is attached to
 * several places that are not the same place (e.g. one "city pillar shrine"
 * photo on the shrines of a dozen provinces — a generic name matched a single
 * Commons file). A photo shared by records within 3 km of each other is kept:
 * those are duplicate entries of one place. No photo beats a wrong photo.
 */

import { haversineKm } from '@/lib/geo/distance';
import type { PlaceRecord } from './types';

const SAME_PLACE_KM = 3;

function farApart(a: PlaceRecord, b: PlaceRecord): boolean {
  if (a.latitude === null || a.longitude === null || b.latitude === null || b.longitude === null) {
    return true; // unknown location cannot vouch for a shared photo
  }
  return haversineKm(a.latitude, a.longitude, b.latitude, b.longitude) > SAME_PLACE_KM;
}

/** Mutates `places`; returns how many (place, photo) attachments were removed. */
export function removeAmbiguousImages(places: PlaceRecord[]): number {
  const byUrl = new Map<string, PlaceRecord[]>();
  for (const place of places) {
    for (const image of place.images) {
      const list = byUrl.get(image.url);
      if (list) list.push(place);
      else byUrl.set(image.url, [place]);
    }
  }

  const untrusted = new Set<string>();
  for (const [url, owners] of byUrl) {
    if (owners.length < 2) continue;
    const anyFar = owners.some((a, i) => owners.slice(i + 1).some((b) => farApart(a, b)));
    if (anyFar) untrusted.add(url);
  }

  let removed = 0;
  for (const place of places) {
    const before = place.images.length;
    place.images = place.images.filter((image) => !untrusted.has(image.url));
    removed += before - place.images.length;
  }
  return removed;
}
