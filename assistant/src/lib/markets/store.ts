/** Market queries. Open/closed is worked out from the clock, so it is always live. */

import snapshot from '@/data/markets.json';
import { haversineKm } from '@/lib/geo/distance';
import type { Market } from './build';
import { isOpenAt, thaiClock } from './hours';

const markets = (snapshot as unknown as { markets: Market[] }).markets;

export const marketCount = markets.length;

/** Markets held on a weekday (0 = Sunday); weekly ones before everyday ones. */
export function marketsOn(day: number, provinceSlug?: string): Market[] {
  return markets
    .filter((m) => m.days.includes(day) && (!provinceSlug || m.provinceSlug === provinceSlug))
    .sort(
      (a, b) =>
        Number(a.days.length === 7) - Number(b.days.length === 7) ||
        Number(a.source === 'osm') - Number(b.source === 'osm') ||
        a.nameTh.localeCompare(b.nameTh, 'th'),
    );
}

export function openNow(now: Date = new Date()): Market[] {
  const clock = thaiClock(now);
  return markets.filter((m) => isOpenAt(m, clock));
}

/** Markets on a weekday near any of the given points, closest first. */
export function marketsNear(points: Array<{ lat: number; lng: number }>, day: number, radiusKm = 30, limit = 3): Array<Market & { km: number }> {
  if (points.length === 0) return [];
  return markets
    .filter((m) => m.days.includes(day))
    .map((m) => ({ ...m, km: Math.round(Math.min(...points.map((p) => haversineKm(p.lat, p.lng, m.lat, m.lng))) * 10) / 10 }))
    .filter((m) => m.km <= radiusKm)
    .sort((a, b) => Number(a.days.length === 7) - Number(b.days.length === 7) || a.km - b.km)
    .slice(0, limit);
}
