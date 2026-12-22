/**
 * Walking streets, weekend and night markets: things that happen every week and
 * are never announced. TAT records (opening text) + OpenStreetMap marketplaces.
 */

import { haversineKm } from '@/lib/geo/distance';
import type { PlaceRecord } from '@/lib/data-sources/types';
import { parseOsmHours, parseThaiHours, type MarketHours } from './hours';

export interface Market extends MarketHours {
  id: string;
  nameTh: string;
  provinceSlug: string;
  lat: number;
  lng: number;
  source: 'tat' | 'osm';
  /** Our place page for TAT records; the OSM object otherwise. */
  href: string;
  /** Year the opening times were last recorded; null when unknown. */
  year: number | null;
}

const OUTING =
  /ถนนคนเดิน|ถนนฅนเดิน|ตลาดนัด|ตลาดน้ำ|โต้รุ่ง|ย้อนยุค|ตลาดเก่า|ตลาดโบราณ|ประชารัฐ|(?<!ลิก)ไนท์|กาดมั่ว|กาดกอง|กาดนัด|ถนน(?:สาย)?วัฒนธรรม|หลาด|ข่วง|night|walking|weekend|sunday|saturday|friday|floating/i;
const MARKET = /ตลาด|กาด|market/i;
/** Names that say nothing about which market it is. */
const GENERIC = /^(?:the )?(?:local |fresh |morning |night ?|weekly |food |street |evening )*market$|^ตลาด(?:สด|เช้า|เย็น|นัด)?$|^ตลาด\s*\d+$/i;

function worthListing(name: string, hours: MarketHours): boolean {
  if (GENERIC.test(name.trim()) || !(OUTING.test(name) || MARKET.test(name))) return false;
  // Open every day: only the kind people go out for, not everyday fresh markets.
  return hours.days.length < 7 || (OUTING.test(name) && (hours.open === null || hours.open >= 14 * 60 || /น้ำ|เก่า|โบราณ|floating/i.test(name)));
}

export function marketsFromPlaces(places: readonly PlaceRecord[]): Market[] {
  return places.flatMap((p) => {
    if (p.latitude === null || p.longitude === null || !p.provinceSlug) return [];
    if (!OUTING.test(p.nameTh) && !/^(?:ตลาด|กาด)/.test(p.nameTh)) return [];
    const hours = parseThaiHours(p.openingHoursRaw);
    if (!hours || !worthListing(p.nameTh, hours)) return [];
    return [
      {
        id: p.slug, nameTh: p.nameTh, provinceSlug: p.provinceSlug, lat: p.latitude, lng: p.longitude, source: 'tat' as const,
        href: `/places/${p.slug}`, year: Number(p.lastUpdated?.slice(0, 4)) || null, ...hours,
      },
    ];
  });
}

export interface OsmElement {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

export function marketsFromOsm(elements: OsmElement[], places: readonly PlaceRecord[]): Market[] {
  const located = places.filter((p) => p.latitude !== null && p.longitude !== null && p.provinceSlug);
  return elements.flatMap((e) => {
    const lat = e.lat ?? e.center?.lat;
    const lng = e.lon ?? e.center?.lon;
    const name = e.tags?.['name:th'] ?? e.tags?.name;
    const hours = parseOsmHours(e.tags?.opening_hours);
    if (lat === undefined || lng === undefined || !name || !hours || !worthListing(name, hours)) return [];
    // OSM has no province on the point: take it from the nearest known place.
    let best: PlaceRecord | null = null;
    let bestKm = 25;
    for (const p of located) {
      if (Math.abs((p.latitude as number) - lat) > 0.25) continue;
      const km = haversineKm(lat, lng, p.latitude as number, p.longitude as number);
      if (km < bestKm) [best, bestKm] = [p, km];
    }
    if (!best) return [];
    const checked = e.tags?.['check_date:opening_hours'] ?? e.tags?.check_date;
    return [
      {
        id: `osm-${e.type[0]}${e.id}`, nameTh: name.slice(0, 80), provinceSlug: best.provinceSlug as string,
        lat: Number(lat.toFixed(5)), lng: Number(lng.toFixed(5)), source: 'osm' as const,
        href: `https://www.openstreetmap.org/${e.type}/${e.id}`, year: Number(checked?.slice(0, 4)) || null, ...hours,
      },
    ];
  });
}

/** TAT first; an OSM market within 300 m of one already listed is the same market. */
export function mergeMarkets(tat: Market[], osm: Market[]): Market[] {
  const out: Market[] = [];
  for (const market of [...tat, ...osm]) {
    const twin = out.some((m) => haversineKm(m.lat, m.lng, market.lat, market.lng) < 0.3);
    if (!twin) out.push(market);
  }
  return out;
}
