/**
 * Joins a fresh TAT download into the committed snapshot without losing work.
 *
 * TAT's file has no photos, so writing it straight over the snapshot would wipe every
 * photo and Wikipedia summary. Records are matched by id and keep what we added; only
 * places that are new (or that moved) are left for the photo job to look up.
 */

import { haversineKm } from '@/lib/geo/distance';
import type { PlaceRecord } from './types';

/** A download with fewer records than this share of the old list is treated as broken. */
const MIN_SHARE = 0.9;
/** Moved further than this: look for photos around the new position as well. */
const MOVED_KM = 1;

export interface MergeResult {
  places: PlaceRecord[];
  added: PlaceRecord[];
  removed: number;
  /** Known places whose own TAT data (text, hours, position...) changed. */
  changed: number;
}

const withoutOurFields = (p: PlaceRecord) =>
  JSON.stringify({ ...p, images: [], wikipedia: undefined, geoEnrichedAt: undefined, photoSearchedAt: undefined });

/** Null = unknown; gaining or losing a position counts as moving. */
function moved(a: PlaceRecord, b: PlaceRecord): boolean {
  if (a.latitude === null || a.longitude === null || b.latitude === null || b.longitude === null) {
    return a.latitude !== b.latitude || a.longitude !== b.longitude;
  }
  return haversineKm(a.latitude, a.longitude, b.latitude, b.longitude) > MOVED_KM;
}

/** Throws, so that nothing is written, when the download looks incomplete. */
export function mergePlaces(existing: readonly PlaceRecord[], incoming: readonly PlaceRecord[]): MergeResult {
  if (incoming.length === 0) throw new Error('the download holds no places');
  if (incoming.length < existing.length * MIN_SHARE) {
    throw new Error(`the download holds ${incoming.length} places, the snapshot ${existing.length}: looks incomplete`);
  }
  const provinces = (list: readonly PlaceRecord[]) => list.filter((p) => p.provinceSlug).length / (list.length || 1);
  if (provinces(incoming) < provinces(existing) * MIN_SHARE) {
    throw new Error('too many places in the download have no known province');
  }

  // TAT lists a few ids twice, so each id holds a queue.
  const known = new Map<string, PlaceRecord[]>();
  for (const place of existing) known.set(place.id, [...(known.get(place.id) ?? []), place]);

  // Pair first: a known place keeps its slug, so its links still work after the update.
  const pairs = incoming.map((fresh) => ({ fresh, old: known.get(fresh.id)?.shift() }));
  const usedSlugs = new Set(pairs.flatMap(({ old }) => (old ? [old.slug] : [])));

  const added: PlaceRecord[] = [];
  let changed = 0;
  const places = pairs.map(({ fresh, old }) => {
    if (old) {
      const place: PlaceRecord = { ...fresh, slug: old.slug, images: old.images };
      if (old.wikipedia) place.wikipedia = old.wikipedia;
      if (old.photoSearchedAt) place.photoSearchedAt = old.photoSearchedAt;
      if (old.geoEnrichedAt && !moved(old, fresh)) place.geoEnrichedAt = old.geoEnrichedAt;
      if (withoutOurFields(place) !== withoutOurFields(old)) changed += 1;
      return place;
    }
    let slug = fresh.slug;
    for (let n = 2; usedSlugs.has(slug); n += 1) slug = `${fresh.slug}-${n}`;
    usedSlugs.add(slug);
    const place = { ...fresh, slug };
    added.push(place);
    return place;
  });

  const removed = [...known.values()].reduce((sum, left) => sum + left.length, 0);
  return { places, added, removed, changed };
}
