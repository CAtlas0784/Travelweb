/**
 * TAT Open Data Catalog — accommodation (dataset `accommodation`, ~27,000 rows).
 *
 * Kept: ACC_STATUS 1 only (2 = temporarily closed; 3 and 4 are records TAT
 * itself marked as duplicates), updated since 2024, with a usable price range.
 * Prices are what the property reported to TAT — a guide, never a live rate.
 */

import { downloadResource, packageShow, pickResource } from '../adapters/ckan';
import { parseLatLng, stripHtml } from '../normalizers/text';
import type { StayRecord } from '../types';

const CKAN_BASE = 'https://datacatalog.tat.or.th';
export const TAT_STAYS_URL = `${CKAN_BASE}/dataset/accommodation`;

export interface TatStay {
  ACC_ID: string | number;
  ACC_NAME_TH: string | null;
  ACC_NAME_EN?: string | null;
  ACC_STATUS: number;
  ACC_LOW_RATE: number | null;
  ACC_HIGH_RATE: number | null;
  ACC_LOCATION: string | null;
  ACC_UPDATED_DATE: string | null;
  ACC_ROOM?: number | null;
  ACC_TEL?: string | null;
  ACC_WEBSITE?: string | null;
  ACCOM_TYPE_NAME?: string | null;
  PROVINCE_NAME_TH: string | null;
  DISTRICT_NAME_TH?: string | null;
  STAR_LEVEL?: number | null;
}

/** Rough box around Thailand; catches swapped or mistyped coordinates. */
function insideThailand(lat: number, lng: number): boolean {
  return lat > 5.5 && lat < 20.6 && lng > 97.2 && lng < 105.8;
}

function website(value: string | null | undefined): string | null {
  const text = value?.trim().split(/\s/)[0] ?? '';
  if (/^https?:\/\/[^\s]+\.[^\s]+$/i.test(text) && text.length < 300) return text;
  return /^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(text) ? `https://${text}` : null;
}

export function normalizeStays(rows: TatStay[], resolveProvince: (nameTh: string) => string | null): StayRecord[] {
  const out: StayRecord[] = [];
  for (const row of rows) {
    if (row.ACC_STATUS !== 1 || (row.ACC_UPDATED_DATE ?? '') < '2024') continue;
    const name = stripHtml(row.ACC_NAME_TH ?? row.ACC_NAME_EN)?.replace(/\s+/g, ' ').trim();
    const provinceSlug = row.PROVINCE_NAME_TH ? resolveProvince(row.PROVINCE_NAME_TH) : null;
    const rates = [Number(row.ACC_LOW_RATE), Number(row.ACC_HIGH_RATE)].filter((n) => n >= 150 && n <= 200_000);
    if (!name || !provinceSlug || rates.length === 0) continue;
    const point = parseLatLng(row.ACC_LOCATION);
    const usable = point && insideThailand(point.lat, point.lng) ? point : null;
    out.push({
      id: String(row.ACC_ID),
      nameTh: name.slice(0, 120),
      typeTh: row.ACCOM_TYPE_NAME?.trim() || null,
      provinceSlug,
      districtTh: row.DISTRICT_NAME_TH?.trim() || null,
      lat: usable ? Number(usable.lat.toFixed(5)) : null,
      lng: usable ? Number(usable.lng.toFixed(5)) : null,
      low: Math.min(...rates),
      high: Math.max(...rates),
      rooms: Number(row.ACC_ROOM) > 0 ? Number(row.ACC_ROOM) : null,
      star: Number(row.STAR_LEVEL) >= 1 && Number(row.STAR_LEVEL) <= 5 ? Number(row.STAR_LEVEL) : null,
      phone: row.ACC_TEL?.replace(/\s+/g, ' ').trim().slice(0, 60) || null,
      website: website(row.ACC_WEBSITE),
      updated: (row.ACC_UPDATED_DATE ?? '').slice(0, 10),
    });
  }
  // The same property is sometimes entered twice: keep the newest per name + province.
  const best = new Map<string, StayRecord>();
  for (const stay of out) {
    const key = `${stay.nameTh.replace(/\s/g, '')}|${stay.provinceSlug}|${stay.districtTh}`;
    const other = best.get(key);
    if (!other || stay.updated > other.updated) best.set(key, stay);
  }
  return [...best.values()].sort((a, b) => a.id.localeCompare(b.id));
}

export async function fetchStays(): Promise<TatStay[]> {
  const resource = pickResource(await packageShow(CKAN_BASE, 'accommodation'), 'json');
  if (!resource?.url) throw new Error('accommodation has no JSON resource');
  const parsed = JSON.parse((await downloadResource(resource.url)).replace(/^\uFEFF/, '')) as Record<string, unknown>;
  const rows = Object.values(parsed).find(Array.isArray) as TatStay[] | undefined;
  if (!rows) throw new Error('unexpected accommodation file structure');
  return rows;
}
