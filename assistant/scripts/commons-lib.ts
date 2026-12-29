/**
 * Shared helpers for the Wikimedia enrichment scripts (read-only public APIs):
 * a polite JSON fetcher, Commons file metadata, and the relevance test that
 * decides whether a photo really shows a given place.
 */

import geo from '../src/data/geo.json';
import { haversineKm } from '../src/lib/geo/distance';
import type { PlaceRecord } from '../src/lib/data-sources/types';

// Province names and administrative words say WHERE a place is, not WHICH place it is.
const LOCATION_WORDS = [
  ...(geo as { provinces: Array<{ nameTh: string }> }).provinces.map((p) => p.nameTh),
  'จังหวัด', 'อำเภอ', 'เมือง', 'กรุงเทพมหานคร', 'พิพิธภัณฑสถานแห่งชาติ', 'สถานแห่งชาติ',
].sort((a, b) => b.length - a.length);

export const UA = 'SiamAtlas-dataset-builder/1.0 (educational portfolio; read-only enrichment)';
// Wikimedia throttles anonymous clients hard (429 + retry-after): pause before every call.
export const CALL_GAP_MS = 1100;

export const COMMONS = 'https://commons.wikimedia.org/w/api.php';
export const wikiApi = (lang: string) => `https://${lang}.wikipedia.org/w/api.php`;

const GENERIC_TH = [
  'อุทยานแห่งชาติ', 'วนอุทยาน', 'เขตรักษาพันธุ์สัตว์ป่า', 'ท่าอากาศยาน', 'พระราชวัง', 'พระตำหนัก',
  'สวนสัตว์', 'พิพิธภัณฑ์', 'น้ำตก', 'วัด', 'ตลาด', 'หาด', 'เกาะ', 'ถ้ำ', 'ชุมชน', 'บ้าน', 'สวน',
  'ศูนย์', 'โครงการ', 'เขื่อน', 'อ่างเก็บน้ำ', 'ภูเขา', 'เขา', 'ภู', 'อุทยาน',
];
const GENERIC_EN = new Set([
  'national', 'park', 'forest', 'waterfall', 'temple', 'wat', 'community', 'district', 'beach',
  'island', 'market', 'dam', 'shrine', 'airport', 'the', 'and', 'city', 'province', 'thailand',
  'view', 'of', 'museum', 'center', 'centre', 'garden', 'farm', 'resort', 'cave', 'mountain',
  'ko', 'khao', 'ban', 'house', 'old', 'new', 'royal', 'project', 'zoo',
]);

// Wikimedia responses are loosely shaped; every field is checked where it is read.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Json = Record<string, any>;

export const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();

/** Thai name without generic leading words ("น้ำตกเอราวัณ" -> "เอราวัณ"). */
export function thDistinct(name: string): string {
  let out = norm(name).replace(/[()（）"'“”]/g, ' ').replace(/\s+/g, ' ').trim();
  for (let i = 0; i < 2; i++) {
    for (const g of GENERIC_TH) {
      if (out.startsWith(g) && out.length - g.length >= 2) out = out.slice(g.length).trim();
    }
  }
  return out;
}

/** Distinctive English words of a name (generic words like "park" removed). */
export function enTokens(name: string | null): string[] {
  if (!name) return [];
  return norm(name)
    .replace(/[^a-z0-9\u0e00-\u0e7f ]/g, ' ')
    .split(' ')
    .filter((t) => t.length >= 3 && !GENERIC_EN.has(t));
}

export function stripHtml(html: string | undefined): string {
  return (html ?? '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
}

export async function api(base: string, params: Record<string, string>): Promise<Json> {
  const url = `${base}?${new URLSearchParams({ format: 'json', formatversion: '2', origin: '*', ...params })}`;
  for (let attempt = 0; attempt <= 6; attempt++) {
    await new Promise((r) => setTimeout(r, CALL_GAP_MS));
    const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(25_000) });
    if (res.status === 429 || res.status === 503) {
      const ra = Number(res.headers.get('retry-after'));
      await new Promise((r) => setTimeout(r, ((Number.isFinite(ra) && ra > 0 ? ra : 2 ** attempt * 1.5) + 1) * 1000));
      continue;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as Json;
  }
  throw new Error('rate limited');
}

export interface FileInfo {
  title: string;
  url: string;
  width: number;
  height: number;
  mime: string;
  license: string;
  artist: string;
  desc: string;
  /** Commons categories, object name — used only for the relevance test. */
  context: string;
  /** Where the photo was taken, when the file says so. */
  lat: number | null;
  lng: number | null;
}

const FILE_PROPS = { prop: 'imageinfo', iiprop: 'url|mime|size|extmetadata', iiurlwidth: '800' };

function toFileInfos(body: Json): FileInfo[] {
  const pages = ((body.query?.pages ?? []) as Json[]).sort((x, y) => (x.index ?? 0) - (y.index ?? 0));
  return pages.flatMap((page) => {
    const info = page.imageinfo?.[0];
    if (!info?.thumburl) return [];
    const meta = info.extmetadata ?? {};
    return [
      {
        title: page.title as string,
        url: info.thumburl as string,
        width: info.width ?? 0,
        height: info.height ?? 0,
        mime: info.mime ?? '',
        license: stripHtml(meta.LicenseShortName?.value) || '',
        artist: stripHtml(meta.Artist?.value) || 'Wikimedia Commons contributor',
        desc: stripHtml(meta.ImageDescription?.value),
        context: `${stripHtml(meta.Categories?.value).replace(/\|/g, ' ')} ${stripHtml(meta.ObjectName?.value)}`,
        lat: page.coordinates?.[0]?.lat ?? null,
        lng: page.coordinates?.[0]?.lon ?? null,
      },
    ];
  });
}

export async function fileInfos(titles: string[]): Promise<Map<string, FileInfo>> {
  if (titles.length === 0) return new Map();
  const body = await api(COMMONS, { action: 'query', titles: titles.join('|'), ...FILE_PROPS });
  return new Map(toFileInfos(body).map((f) => [f.title, f]));
}

/** Files geotagged around a point with their metadata, nearest first — one request. */
export async function filesNear(lat: number, lng: number, limit: number): Promise<FileInfo[]> {
  const body = await api(COMMONS, {
    action: 'query',
    generator: 'geosearch',
    ggscoord: `${lat}|${lng}`,
    ggsradius: '1200',
    ggslimit: String(limit),
    ggsnamespace: '6',
    ...FILE_PROPS,
  });
  return toFileInfos(body);
}

const EN_LOCATION_WORDS = new Set(
  (geo as { provinces: Array<{ nameEn: string }> }).provinces.flatMap((p) =>
    p.nameEn.toLowerCase().split(/[\s-]+/).filter((w) => w.length >= 3),
  ),
);

// A place type named in the record must also appear in the photo's text: a
// "Pata Zoo" photo has to say zoo, not show the Pata department store.
const TYPE_WORDS: Array<{ en: string; th: string }> = [
  { en: 'museum', th: 'พิพิธภัณฑ์' },
  { en: 'zoo', th: 'สวนสัตว์' },
  { en: 'waterfall', th: 'น้ำตก' },
  { en: 'cave', th: 'ถ้ำ' },
  { en: 'market', th: 'ตลาด' },
  { en: 'dam', th: 'เขื่อน' },
];

/**
 * Does this file's own text (title, description, categories, object name)
 * name the place? A photo merely geotagged nearby is NOT enough — that is how
 * an energy-drink photo ended up on a museum — and neither is a photo that only
 * shares the province name or lacks the place type (museum, zoo, waterfall...).
 */
export function photoMentionsPlace(f: FileInfo, place: Pick<PlaceRecord, 'nameTh' | 'nameEn'>): boolean {
  const text = norm(`${f.title.replace(/^File:/, '')} ${f.desc} ${f.context}`);
  const nameEn = norm(place.nameEn ?? '');
  const nameThNorm = norm(place.nameTh);

  for (const type of TYPE_WORDS) {
    const named = nameEn.split(/[^a-z]+/).includes(type.en) || nameThNorm.includes(type.th);
    if (named && !text.includes(type.en) && !text.includes(type.th)) return false;
  }

  let distinct = thDistinct(place.nameTh);
  for (const word of LOCATION_WORDS) distinct = distinct.split(word).join(' ');
  distinct = distinct.replace(/\s+/g, ' ').trim();
  if (distinct.length >= 3 && text.includes(distinct)) return true;
  if (nameThNorm.length >= 4 && text.includes(nameThNorm)) return true;

  const tokens = enTokens(place.nameEn).filter((t) => !EN_LOCATION_WORDS.has(t));
  return tokens.length > 0 && tokens.every((t) => text.includes(t));
}

/** Files whose own page contains this exact name, best match first — one request. */
export async function filesNamed(name: string, limit: number): Promise<FileInfo[]> {
  const body = await api(COMMONS, {
    action: 'query',
    generator: 'search',
    gsrsearch: `"${name.replace(/"/g, ' ').trim()}"`,
    gsrnamespace: '6',
    gsrlimit: String(limit),
    ...FILE_PROPS,
    prop: 'imageinfo|coordinates',
    colimit: 'max',
  });
  return toFileInfos(body);
}

const provinceBySlug = new Map(
  (geo as { provinces: Array<{ slug: string; nameTh: string; nameEn: string }> }).provinces.map((p) => [p.slug, p]),
);
const SAME_PLACE_KM = 3;
// Names many places share: the province alone does not tell which one the photo shows.
const COMMON_NAMES = ['จุดชมวิว', 'ถนนคนเดิน', 'ตลาดน้ำ', 'ตลาดนัด', 'ศาลเจ้า', 'อนุสาวรีย์', 'สวนสาธารณะ', 'หอนาฬิกา', 'ท่าเรือ', 'สะพาน'];

/**
 * A photo found by NAME can show a place of the same name elsewhere (Thailand has many
 * a "วัดโพธิ์ชัย"). So besides naming the place, the file must say where it was taken:
 * by its position (within 3 km), or, without one, by naming the place's province.
 */
export function photoIsHere(
  f: FileInfo,
  place: Pick<PlaceRecord, 'nameTh' | 'nameEn' | 'latitude' | 'longitude' | 'provinceSlug'>,
): boolean {
  if (!photoMentionsPlace(f, place)) return false;
  if (f.lat !== null && f.lng !== null && place.latitude !== null && place.longitude !== null) {
    return haversineKm(f.lat, f.lng, place.latitude, place.longitude) <= SAME_PLACE_KM;
  }
  const province = provinceBySlug.get(place.provinceSlug ?? '');
  if (!province) return false;
  let rest = norm(place.nameTh);
  for (const word of [...COMMON_NAMES, ...LOCATION_WORDS]) rest = rest.split(word).join(' ');
  if (thDistinct(rest).length < 3) return false;
  const text = norm(`${f.title} ${f.desc} ${f.context}`);
  // Ayutthaya is rarely written with its full name.
  const names = [province.nameTh, province.nameEn, province.nameTh.replace(/^พระนครศรี/, ''), province.nameEn.replace(/^Phra Nakhon Si /, '')];
  return names.some((name) => text.includes(norm(name)));
}
