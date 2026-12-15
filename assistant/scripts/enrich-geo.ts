/**
 * Geo-based enrichment ETL (free sources, no API key).
 *
 * For every place that has coordinates, asks Wikimedia (read-only public APIs):
 *   1. Wikipedia (th, then en) geosearch around the point -> a matching
 *      article gives a real summary (CC BY-SA) and its lead photo.
 *   2. Commons geosearch around the point -> geotagged photos of that exact
 *      location (each file carries its own license + author).
 *
 * Relevance rules (no invented data, no look-alike photos):
 *   - A Wikipedia article is accepted only if its title and the place name
 *     share a distinctive name (not a generic word like "วัด"/"temple").
 *   - A Commons photo is accepted if its title matches the name within 1.2 km,
 *     or it is geotagged within 120 m of the point. Maps/logos/flags/signs and
 *     non-jpeg/png files are skipped. Only free licenses are accepted.
 *   - Up to 3 photos per place; the credit string names author + license.
 *
 * Resumable: progress is checkpointed into the snapshot every 200 places and
 * on Ctrl+C; places already enriched (or already attempted) are skipped.
 *
 * Usage:
 *   npm run data:enrich                (all places)
 *   npm run data:enrich -- --sample 20 (dry run on 20 random places, no write)
 */

import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { join } from 'node:path';

import { removeAmbiguousImages } from '../src/lib/data-sources/image-clean';
import type { PlaceImage, PlaceRecord, PlacesSnapshot } from '../src/lib/data-sources/types';

const OUT_PATH = join(process.cwd(), 'src', 'data', 'places.json.gz');
const UA = 'SiamAtlas-dataset-builder/1.0 (educational portfolio; read-only enrichment)';
// Wikimedia throttles anonymous clients hard (429 + retry-after), so stay polite:
// one worker, a pause before every API call, and the most complete records first
// so a partial run still improves the places users are most likely to see.
const CONCURRENCY = 1;
const CALL_GAP_MS = 1100;
const CHECKPOINT_EVERY = 200;
const MAX_PHOTOS = 3;

const BLACKLIST = /\b(map|logo|flag|seal|coat|sign|icon|chart|diagram|plan|emblem|svg|locator|banner|poster|screenshot)\b/i;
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

type Json = Record<string, any>;

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();

function thDistinct(name: string): string {
  let out = norm(name).replace(/[()（）"'“”]/g, ' ').replace(/\s+/g, ' ').trim();
  for (let i = 0; i < 2; i++) {
    for (const g of GENERIC_TH) {
      if (out.startsWith(g) && out.length - g.length >= 2) out = out.slice(g.length).trim();
    }
  }
  return out;
}

function enTokens(name: string | null): string[] {
  if (!name) return [];
  return norm(name)
    .replace(/[^a-z0-9฀-๿ ]/g, ' ')
    .split(' ')
    .filter((t) => t.length >= 3 && !GENERIC_EN.has(t));
}

function stripHtml(html: string | undefined): string {
  return (html ?? '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
}

async function api(base: string, params: Record<string, string>): Promise<Json> {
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

const COMMONS = 'https://commons.wikimedia.org/w/api.php';
const wikiApi = (lang: string) => `https://${lang}.wikipedia.org/w/api.php`;

interface FileInfo {
  title: string;
  url: string;
  width: number;
  height: number;
  mime: string;
  license: string;
  artist: string;
  desc: string;
}

async function fileInfos(titles: string[]): Promise<Map<string, FileInfo>> {
  const out = new Map<string, FileInfo>();
  if (titles.length === 0) return out;
  const body = await api(COMMONS, {
    action: 'query',
    titles: titles.join('|'),
    prop: 'imageinfo',
    iiprop: 'url|mime|size|extmetadata',
    iiurlwidth: '800',
  });
  for (const page of (body.query?.pages ?? []) as Json[]) {
    const info = page.imageinfo?.[0];
    if (!info?.thumburl) continue;
    const meta = info.extmetadata ?? {};
    out.set(page.title as string, {
      title: page.title,
      url: info.thumburl,
      width: info.width ?? 0,
      height: info.height ?? 0,
      mime: info.mime ?? '',
      license: stripHtml(meta.LicenseShortName?.value) || '',
      artist: stripHtml(meta.Artist?.value) || 'Wikimedia Commons contributor',
      desc: stripHtml(meta.ImageDescription?.value),
    });
  }
  return out;
}

function usable(f: FileInfo): boolean {
  const base = f.title.replace(/^File:/, '').replace(/\.[a-z0-9]+$/i, '');
  if (BLACKLIST.test(base)) return false;
  if (!/jpeg|png/.test(f.mime)) return false;
  if (f.width < 500 || f.height < 300) return false;
  return /^(cc|public domain|pd|gfdl|attribution)/i.test(f.license);
}

function toImage(f: FileInfo, fallbackAlt: string): PlaceImage {
  return {
    url: f.url,
    alt: f.desc.slice(0, 160) || fallbackAlt,
    credit: `${f.artist.slice(0, 80)} — ${f.license}, via Wikimedia Commons (${f.title})`,
  };
}

function titleMatches(title: string, thName: string, enName: string | null): boolean {
  const t = norm(title);
  const d = thDistinct(thName);
  if (d.length >= 3 && t.includes(d)) return true;
  const tok = enTokens(enName);
  if (tok.length > 0 && tok.every((x) => t.includes(x))) return true;
  return false;
}

interface WikiHit {
  lang: string;
  title: string;
  url: string;
  extract: string;
  pageImage: string | null;
}

async function wikiMatch(place: PlaceRecord, lang: 'th' | 'en'): Promise<WikiHit | null> {
  const body = await api(wikiApi(lang), {
    action: 'query',
    generator: 'geosearch',
    ggscoord: `${place.latitude}|${place.longitude}`,
    ggsradius: '1500',
    ggslimit: '10',
    prop: 'pageimages|extracts|info',
    piprop: 'name',
    exintro: '1',
    explaintext: '1',
    exchars: '700',
    exlimit: 'max',
    inprop: 'url',
  });
  const pages = (body.query?.pages ?? []) as Json[];
  const name = lang === 'th' ? place.nameTh : (place.nameEn ?? '');
  const other = lang === 'th' ? place.nameEn : place.nameTh;
  for (const page of pages.sort((a, b) => (a.index ?? 0) - (b.index ?? 0))) {
    const title = page.title as string;
    const ok =
      lang === 'th'
        ? titleMatches(title, place.nameTh, null) || (other ? titleMatches(title, name, other) : false)
        : titleMatches(title, place.nameTh, place.nameEn);
    if (!ok) continue;
    const extract = ((page.extract as string) ?? '').trim();
    if (extract.length < 80) continue;
    return {
      lang,
      title,
      url: page.fullurl as string,
      extract,
      pageImage: page.pageimage ? `File:${(page.pageimage as string).replace(/_/g, ' ')}` : null,
    };
  }
  return null;
}

async function commonsNear(place: PlaceRecord): Promise<Array<{ title: string; dist: number }>> {
  const body = await api(COMMONS, {
    action: 'query',
    list: 'geosearch',
    gscoord: `${place.latitude}|${place.longitude}`,
    gsradius: '1200',
    gslimit: '30',
    gsnamespace: '6',
  });
  return ((body.query?.geosearch ?? []) as Json[]).map((g) => ({ title: g.title as string, dist: g.dist as number }));
}

export interface EnrichResult {
  images: PlaceImage[];
  wiki: WikiHit | null;
}

export async function enrichPlace(place: PlaceRecord): Promise<EnrichResult> {
  const found: PlaceImage[] = [];
  const seen = new Set<string>();
  const wiki = (await wikiMatch(place, 'th')) ?? (place.nameEn ? await wikiMatch(place, 'en') : null);

  const near = await commonsNear(place);
  const candidates: Array<{ title: string; rank: number }> = [];
  if (wiki?.pageImage) candidates.push({ title: wiki.pageImage, rank: 0 });
  for (const n of near) {
    const named = titleMatches(n.title.replace(/^File:/, ''), place.nameTh, place.nameEn);
    if (named) candidates.push({ title: n.title, rank: 1 + n.dist / 10_000 });
    else if (n.dist <= 120) candidates.push({ title: n.title, rank: 2 + n.dist / 1000 });
  }
  candidates.sort((a, b) => a.rank - b.rank);
  const titles = [...new Set(candidates.map((c) => c.title))].slice(0, 12);
  const infos = await fileInfos(titles);

  for (const title of titles) {
    const f = infos.get(title);
    if (!f || !usable(f) || seen.has(f.url)) continue;
    seen.add(f.url);
    found.push(toImage(f, place.nameTh));
    if (found.length >= MAX_PHOTOS) break;
  }
  return { images: found, wiki };
}

function save(snapshot: PlacesSnapshot): void {
  // Never persist a photo that ended up on unrelated places.
  removeAmbiguousImages(snapshot.places);
  snapshot.generatedAt = new Date().toISOString();
  const tmp = `${OUT_PATH}.tmp`;
  writeFileSync(tmp, gzipSync(JSON.stringify(snapshot), { level: 9 }));
  renameSync(tmp, OUT_PATH);
}

async function main(): Promise<void> {
  const sampleArg = process.argv.indexOf('--sample');
  const sample = sampleArg >= 0 ? Number(process.argv[sampleArg + 1]) || 20 : 0;
  // CI time budget: stop cleanly (and save) before the runner's job limit.
  const budgetArg = process.argv.indexOf('--max-minutes');
  const maxMinutes = budgetArg >= 0 ? Number(process.argv[budgetArg + 1]) || 0 : 0;
  const deadline = maxMinutes > 0 ? Date.now() + maxMinutes * 60_000 : Infinity;

  const snapshot = JSON.parse(gunzipSync(readFileSync(OUT_PATH)).toString('utf8')) as PlacesSnapshot;
  const hasCoords = (p: PlaceRecord) => p.latitude !== null && p.longitude !== null;

  const completeness = (p: PlaceRecord) =>
    Math.min((p.descriptionTh ?? '').length, 600) / 600 +
    (p.openingHoursRaw ? 0.5 : 0) +
    (p.addressTh ? 0.3 : 0) +
    (p.phone || p.websiteUrl ? 0.2 : 0) +
    (p.nameEn ? 0.3 : 0);
  let pending = snapshot.places
    .filter((p) => hasCoords(p) && !p.geoEnrichedAt)
    .sort((a, b) => completeness(b) - completeness(a));
  if (sample > 0) {
    pending = [...pending].sort(() => Math.random() - 0.5).slice(0, sample);
  }
  console.log(`[enrich] places=${snapshot.places.length} to-process=${pending.length}${sample ? ' (dry run)' : ''}`);

  let cursor = 0;
  let withPhoto = 0;
  let withWiki = 0;
  let failed = 0;
  let sincePersist = 0;
  const started = Date.now();
  let stopping = false;
  process.on('SIGINT', () => {
    stopping = true;
  });

  async function worker(): Promise<void> {
    while (cursor < pending.length && !stopping && Date.now() < deadline) {
      const place = pending[cursor++];
      try {
        const { images, wiki } = await enrichPlace(place);
        if (images.length > 0) {
          const existing = new Set(place.images.map((i) => i.url));
          for (const img of images) if (!existing.has(img.url)) place.images.push(img);
          withPhoto += 1;
        }
        if (wiki) {
          place.wikipedia = { lang: wiki.lang, title: wiki.title, url: wiki.url, extract: wiki.extract };
          withWiki += 1;
        }
        place.geoEnrichedAt = new Date().toISOString().slice(0, 10);
        if (sample) {
          console.log(
            `${place.nameTh} | photos=${images.length} wiki=${wiki ? wiki.title : '-'}` +
              (images[0] ? ` | ${(images[0].credit ?? '').slice(0, 70)}` : ''),
          );
        }
      } catch (error) {
        failed += 1;
        if (failed <= 5) console.warn(`[enrich] ${place.nameTh}: ${error instanceof Error ? error.message : error}`);
      }
      sincePersist += 1;
      if (!sample && sincePersist >= CHECKPOINT_EVERY) {
        sincePersist = 0;
        save(snapshot);
        const rate = cursor / ((Date.now() - started) / 1000);
        console.log(
          `[progress] ${cursor}/${pending.length} photos=${withPhoto} wiki=${withWiki} failed=${failed} ${rate.toFixed(1)}/s`,
        );
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  if (!sample) {
    snapshot.stats = { ...snapshot.stats, imagesFetched: snapshot.places.filter((p) => p.images.length > 0).length };
    save(snapshot);
  }
  console.log(
    `[enrich] processed=${cursor} photos=${withPhoto} wiki=${withWiki} failed=${failed} in ${Math.round((Date.now() - started) / 1000)}s`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
