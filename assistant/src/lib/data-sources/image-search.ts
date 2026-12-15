/**
 * Wikimedia Commons image search (database-free image enrichment).
 *
 * Search: `intitle:` queries on the distinctive tokens of the place's name
 * (English tokens split; Thai names use the name minus generic leading
 * words like อุทยานแห่งชาติ/วัด/น้ำตก). Candidates are then SCORED:
 *   +4 title contains the full place name
 *   +2 × (fraction of distinctive tokens found in title)
 *   +2 file description STARTS with the place name
 *   +1 title contains the distinctive Thai word
 *   − blacklist (map/logo/flag/sign/...) files are skipped outright
 * A photo is accepted only at score ≥ 3, so "bird photographed in Mae Wong"
 * (token match + description mention = 2) is rejected while "Mae Wong
 * National Park" (title match) scores 6.
 *
 * Used by scripts/fetch-images.ts at dataset-build time.
 */

import { stripHtml } from './normalizers/text';

const API = 'https://commons.wikimedia.org/w/api.php';
export const COMMONS_USER_AGENT =
  'SiamAtlas-dataset-builder/1.0 (https://github.com/CAtlas0784/Travelweb; educational portfolio)';

/** Title words that mean the file is NOT a photo of the place itself. */
const TITLE_BLACKLIST =
  /\b(map|logo|flag|seal|coat|sign|icon|chart|diagram|plan|emblem|svg|locator)\b/i;

/** Generic Thai leading words that carry no identifying power. */
const THAI_GENERIC_PREFIXES = [
  'อุทยานแห่งชาติ',
  'วนอุทยาน',
  'เขตรักษาพันธุ์สัตว์ป่า',
  'ท่าอากาศยาน',
  'พระราชวัง',
  'พระตำหนัก',
  'สวนสัตว์',
  'สวนหย่อม',
];

/** Generic English words stripped before building intitle tokens. */
const ENGLISH_GENERIC_WORDS = new Set([
  'national', 'park', 'forest', 'waterfall', 'temple', 'community', 'district',
  'beach', 'island', 'market', 'dam', 'shrine', 'airport', 'the', 'and', 'city',
  'province', 'thailand', 'view', 'of',
]);

export interface CommonsPhoto {
  url: string;
  credit: string;
  alt: string;
}

interface CommonsImageInfo {
  thumburl?: string;
  mime?: string;
  width?: number;
  height?: number;
  extmetadata?: {
    LicenseShortName?: { value?: string };
    Artist?: { value?: string };
    ImageDescription?: { value?: string };
  };
}

interface CommonsSearchPage {
  title: string;
  imageinfo?: CommonsImageInfo[];
}

function normalize(text: string): string {
  return text.toLowerCase().replace(/\s+/g, ' ').trim();
}

/** Strips generic leading words from a Thai place name: "อุทยานแห่งชาติแม่วงก์" → "แม่วงก์". */
function thaiDistinctive(name: string): string {
  let out = normalize(name);
  for (const prefix of THAI_GENERIC_PREFIXES) {
    if (out.startsWith(prefix)) {
      out = out.slice(prefix.length).trim();
    }
  }
  return out;
}

function englishTokens(name: string): string[] {
  return normalize(name)
    .split(' ')
    .filter((t) => t.length >= 3 && !ENGLISH_GENERIC_WORDS.has(t));
}

async function fetchJson(url: string): Promise<{
  query?: { pages?: Record<string, CommonsSearchPage> };
}> {
  // 429-aware: backs off per Retry-After (or doubling delay), up to 3 retries,
  // so bulk builds never lose places to transient rate limits.
  for (let attempt = 0; attempt <= 3; attempt++) {
    const response = await fetch(url, {
      headers: { 'User-Agent': COMMONS_USER_AGENT },
      signal: AbortSignal.timeout(20_000),
    });
    if (response.status === 429 && attempt < 3) {
      const retryAfter = Number(response.headers.get('retry-after'));
      const wait =
        Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 1500 * 2 ** attempt;
      await new Promise((resolve) => setTimeout(resolve, wait));
      continue;
    }
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return (await response.json()) as { query?: { pages?: Record<string, CommonsSearchPage> } };
  }
  throw new Error('HTTP 429 persisted after retries');
}

async function searchIntitle(terms: string[]): Promise<CommonsSearchPage[]> {
  const query = terms.map((t) => `intitle:${t}`).join(' ');
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    generator: 'search',
    gsrsearch: query,
    gsrnamespace: '6',
    gsrlimit: '8',
    prop: 'imageinfo',
    iiprop: 'url|mime|size|extmetadata',
    iiurlwidth: '800',
  });
  const body = await fetchJson(`${API}?${params.toString()}`);
  return Object.values(body.query?.pages ?? {});
}

function scoreCandidate(
  base: string,
  description: string,
  fullName: string,
  tokens: string[],
  distinctive: string,
): number {
  const title = normalize(base);
  const desc = normalize(description);
  let score = 0;
  if (title.includes(fullName)) score += 4;
  if (tokens.length > 0) {
    const matched = tokens.filter((t) => title.includes(t)).length;
    score += 2 * (matched / tokens.length);
  }
  if (distinctive && title.includes(distinctive)) score += 1;
  if (desc.startsWith(fullName)) score += 2;
  return score;
}

/** Searches Commons and returns the best photo at score ≥ 3, else null. */
export async function findImage(
  searchTokens: string[],
  fullName: string,
  distinctive: string,
): Promise<CommonsPhoto | null> {
  const pages = await searchIntitle(searchTokens);
  const phrase = normalize(fullName);
  let best: { score: number; photo: CommonsPhoto } | null = null;

  for (const page of pages) {
    const title = page.title.replace(/^File:/, '');
    const base = title.replace(/\.(jpe?g|png|tiff?|webp)$/i, '');
    if (TITLE_BLACKLIST.test(base)) continue;

    const info = page.imageinfo?.[0];
    if (!info?.thumburl) continue;
    const mime = info.mime ?? '';
    if (!mime.includes('jpeg') && !mime.includes('png')) continue;
    if ((info.width ?? 0) < 320 || (info.height ?? 0) < 200) continue;

    const description = stripHtml(info.extmetadata?.ImageDescription?.value) ?? '';
    const score = scoreCandidate(base, description, phrase, searchTokens, distinctive);
    if (score < 3) continue;

    const license =
      stripHtml(info.extmetadata?.LicenseShortName?.value) ?? 'ดูเงื่อนไขที่ Commons';
    const artist = stripHtml(info.extmetadata?.Artist?.value) ?? 'Wikimedia Commons contributor';
    const alt = description.slice(0, 160) || base;
    const photo: CommonsPhoto = {
      url: info.thumburl,
      alt,
      credit: `${artist} — ${license}, via Wikimedia Commons (${page.title})`,
    };
    if (!best || score > best.score) best = { score, photo };
  }
  return best?.photo ?? null;
}

/** Builds the intitle search terms for a place from its Thai/English names. */
export function searchTermsFor(place: { nameTh: string; nameEn: string | null }): string[][] {
  const terms: string[][] = [];

  if (place.nameEn) {
    const tokens = englishTokens(place.nameEn);
    if (tokens.length > 0) terms.push(tokens);
  }

  const thDistinctive = thaiDistinctive(place.nameTh);
  if (thDistinctive.length >= 4) terms.push([thDistinctive]);

  const phrase = normalize(place.nameTh);
  if (phrase.length >= 6) terms.push([phrase]);

  return terms;
}

export { thaiDistinctive };

/** Full pipeline for one place: tries every term set, returns the best photo. */
export async function fetchForPlace(place: {
  nameTh: string;
  nameEn: string | null;
}): Promise<CommonsPhoto | null> {
  const fullName = normalize(place.nameTh);
  const enTokens = place.nameEn ? englishTokens(place.nameEn) : [];
  const distinctive = thaiDistinctive(place.nameTh);

  const termSets = searchTermsFor(place);
  for (const tokens of termSets) {
    const hit = await findImage(tokens, fullName, distinctive);
    if (hit) return hit;
  }
  // Last resort: English distinctive tokens alone, when EN tokens differ
  // from what the Thai loop already tried.
  if (enTokens.length > 0 && !termSets.some((t) => t.join(' ') === enTokens.join(' '))) {
    return findImage(enTokens, fullName, distinctive);
  }
  return null;
}

// Re-export for smoke scripts.
export { englishTokens };
