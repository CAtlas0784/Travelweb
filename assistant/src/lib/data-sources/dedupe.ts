/**
 * Duplicate detection for place records.
 *
 * The open dataset lists some places more than once (e.g. the same national
 * park or farm entered twice with slightly different spelling), which showed
 * up as repeated cards with the same photo. Two records are treated as the
 * same place only when they are in the same province AND one of these holds:
 *   - same name (ignoring spaces/punctuation, Thai or English) within 1.5 km
 *   - one name contains the other (≥ 6 chars) within 1 km
 *   - same first photo within 3 km
 * The more complete record is kept; the other stays reachable by its own URL
 * but is hidden from lists, search, recommendations and counts.
 */

import { haversineKm } from '@/lib/geo/distance';
import type { PlaceRecord } from './types';

export function normalizeName(name: string | null | undefined): string {
  return (name ?? '')
    .toLowerCase()
    .replace(/[\s\-–—_.,;:'"“”‘’()[\]{}/\\|&+!?·]/g, '')
    .trim();
}

export function isDuplicatePair(a: PlaceRecord, b: PlaceRecord): boolean {
  if (a.latitude === null || a.longitude === null || b.latitude === null || b.longitude === null) {
    return false;
  }
  const km = haversineKm(a.latitude, a.longitude, b.latitude, b.longitude);
  if (km > 3) return false;

  const thA = normalizeName(a.nameTh);
  const thB = normalizeName(b.nameTh);
  const enA = normalizeName(a.nameEn);
  const enB = normalizeName(b.nameEn);

  const sameName = (thA !== '' && thA === thB) || (enA !== '' && enA === enB);
  if (sameName && km <= 1.5) return true;

  const shorter = Math.min(thA.length, thB.length);
  const contains = shorter >= 6 && (thA.includes(thB) || thB.includes(thA));
  if (contains && km <= 1) return true;

  const photoA = a.images[0]?.url;
  const photoB = b.images[0]?.url;
  if (photoA && photoA === photoB) return true;

  return false;
}

export interface DedupeResult {
  kept: PlaceRecord[];
  /** dropped record id -> the record it duplicates */
  dropped: Map<string, PlaceRecord>;
}

/** Keeps the highest-`score` record of each duplicate group (stable by slug). */
export function dedupePlaces(
  places: readonly PlaceRecord[],
  score: (place: PlaceRecord) => number,
): DedupeResult {
  const ranked = [...places].sort((a, b) => score(b) - score(a) || a.slug.localeCompare(b.slug));
  const keptByProvince = new Map<string, PlaceRecord[]>();
  const kept: PlaceRecord[] = [];
  const dropped = new Map<string, PlaceRecord>();

  for (const place of ranked) {
    const key = place.provinceSlug ?? '-';
    const bucket = keptByProvince.get(key) ?? [];
    const twin = bucket.find((other) => isDuplicatePair(place, other));
    if (twin) {
      dropped.set(place.id, twin);
      continue;
    }
    bucket.push(place);
    keptByProvince.set(key, bucket);
    kept.push(place);
  }

  // Preserve the snapshot's original order for stable pagination.
  const order = new Map(places.map((p, i) => [p.id, i]));
  kept.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  return { kept, dropped };
}
