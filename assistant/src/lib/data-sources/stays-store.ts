/** Read layer for the accommodation snapshot (loaded once per process). */

import { haversineKm } from '@/lib/geo/distance';
import { readSnapshotFile } from './snapshot-file';
import type { StayRecord } from './types';

let cache: { all: StayRecord[]; byId: Map<string, StayRecord> } | null = null;

function load() {
  return cache ?? setStays(readSnapshotFile<{ stays: StayRecord[] }>('stays.json.gz').stays);
}

/** Makes `all` the list every query answers from (called directly in the browser). */
export function setStays(all: StayRecord[]) {
  cache = { all, byId: new Map(all.map((s) => [s.id, s])) };
  return cache;
}

export function getAllStays(): readonly StayRecord[] {
  return load().all;
}

export interface NearbyStay extends StayRecord {
  distanceKm: number;
}

export function getStay(id: string): StayRecord | null {
  return load().byId.get(id) ?? null;
}

export function countStays(): number {
  return load().all.length;
}

/** Stays around a point, nearest first. `maxPrice` compares with the low-season rate. */
export function getStaysNear(query: {
  lat: number;
  lng: number;
  radiusKm: number;
  maxPrice?: number;
  limit?: number;
}): NearbyStay[] {
  const { lat, lng, radiusKm, maxPrice, limit = 30 } = query;
  const out: NearbyStay[] = [];
  for (const stay of load().all) {
    if (stay.lat === null || stay.lng === null) continue;
    if (maxPrice && stay.low > maxPrice) continue;
    if (Math.abs(stay.lat - lat) > radiusKm / 110) continue; // cheap reject before trigonometry
    const distanceKm = haversineKm(lat, lng, stay.lat, stay.lng);
    if (distanceKm <= radiusKm) out.push({ ...stay, distanceKm: Math.round(distanceKm * 10) / 10 });
  }
  return out.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, limit);
}

/** "Near me": within 15 km, or 50 km where that finds only a few. */
export function getStaysAround(query: { lat: number; lng: number; maxPrice?: number }): {
  radiusKm: number;
  stays: NearbyStay[];
} {
  const near = getStaysNear({ ...query, radiusKm: 15, limit: 24 });
  if (near.length >= 6) return { radiusKm: 15, stays: near };
  return { radiusKm: 50, stays: getStaysNear({ ...query, radiusKm: 50, limit: 24 }) };
}

export function listStays(query: {
  provinceSlug?: string;
  maxPrice?: number;
  page?: number;
  pageSize?: number;
}): { stays: StayRecord[]; total: number; page: number; pages: number } {
  const pageSize = query.pageSize ?? 24;
  const matches = load()
    .all.filter((s) => !query.provinceSlug || s.provinceSlug === query.provinceSlug)
    .filter((s) => !query.maxPrice || s.low <= query.maxPrice)
    .sort(
      (a, b) =>
        Number(b.lat !== null) - Number(a.lat !== null) || b.updated.localeCompare(a.updated) || a.id.localeCompare(b.id),
    );
  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  const page = Math.min(Math.max(query.page ?? 1, 1), pages);
  return { stays: matches.slice((page - 1) * pageSize, page * pageSize), total: matches.length, page, pages };
}
