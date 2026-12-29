/**
 * Geo-based enrichment ETL (free sources, no API key).
 *
 * For every place that has coordinates, asks Wikimedia (read-only public APIs):
 *   1. Wikipedia (th, then en) geosearch around the point -> a matching
 *      article gives a real summary (CC BY-SA) and its lead photo.
 *   2. Commons geosearch around the point -> geotagged photos near the place.
 *
 * Relevance rules (no invented data, no look-alike photos):
 *   - A Wikipedia article is accepted only if its title and the place name
 *     share a distinctive name (not a generic word like "วัด"/"temple").
 *   - A Commons photo is accepted only if the FILE ITSELF names the place
 *     (title, description, categories or object name) — being geotagged nearby
 *     is not enough. Maps/logos/flags/signs and non-jpeg/png files are skipped.
 *     Only free licenses are accepted.
 *   - Up to 3 photos per place; the credit string names author + license.
 *   - With --by-name, places still without a photo are also searched on Commons by
 *     name (most files there have no position). See commons-lib.photoIsHere.
 *
 * Resumable: progress is checkpointed into the snapshot every 200 places and
 * on Ctrl+C; places already enriched (or already attempted) are skipped.
 *
 * Usage:
 *   npm run data:enrich                    (all places)
 *   npm run data:enrich -- --sample 20     (dry run on 20 random places, no write)
 *   npm run data:enrich -- --max-minutes N (stop cleanly after N minutes)
 *   npm run data:enrich -- --by-name       (also search by name; each place once)
 *   npm run data:enrich -- --by-name --sample 100   (measure it, no write)
 *   npm run data:enrich -- --count         (print how many places are left, no network)
 */

import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { join } from 'node:path';

import { removeAmbiguousImages } from '../src/lib/data-sources/image-clean';
import type { PlaceImage, PlaceRecord, PlacesSnapshot } from '../src/lib/data-sources/types';
import {
  api,
  enTokens,
  fileInfos,
  filesNamed,
  filesNear,
  norm,
  photoIsHere,
  photoMentionsPlace,
  thDistinct,
  wikiApi,
  type FileInfo,
  type Json,
} from './commons-lib';

const OUT_PATH = join(process.cwd(), 'src', 'data', 'places.json.gz');
// One worker, a pause before every API call (see commons-lib), and the most
// complete records first so a partial run still improves the places users see.
const CONCURRENCY = 1;
const CHECKPOINT_EVERY = 200;
const MAX_PHOTOS = 3;
const NEAR_CANDIDATES = 30;
const NAME_CANDIDATES = 20;

const BLACKLIST = /\b(map|logo|flag|seal|coat|sign|icon|chart|diagram|plan|emblem|svg|locator|banner|poster|screenshot)\b/i;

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
  return tok.length > 0 && tok.every((x) => t.includes(x));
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
  for (const page of pages.sort((a, b) => (a.index ?? 0) - (b.index ?? 0))) {
    const title = page.title as string;
    const ok =
      lang === 'th'
        ? titleMatches(title, place.nameTh, null) ||
          (place.nameEn ? titleMatches(title, place.nameTh, place.nameEn) : false)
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

export interface EnrichResult {
  images: PlaceImage[];
  wiki: WikiHit | null;
}

export async function enrichPlace(place: PlaceRecord): Promise<EnrichResult> {
  const found: PlaceImage[] = [];
  const seen = new Set<string>();
  const wiki = (await wikiMatch(place, 'th')) ?? (place.nameEn ? await wikiMatch(place, 'en') : null);

  // Candidates: the matched article's lead photo first, then the nearest geotagged
  // files. The lead photo usually is one of those, so it rarely costs a request.
  const near = await filesNear(place.latitude as number, place.longitude as number, NEAR_CANDIDATES);
  const infos = new Map(near.map((f) => [f.title, f]));
  const leadTitle = wiki?.pageImage ?? null;
  if (leadTitle && !infos.has(leadTitle)) for (const [k, v] of await fileInfos([leadTitle])) infos.set(k, v);
  const titles = [...new Set([...(leadTitle ? [leadTitle] : []), ...near.map((f) => f.title)])];

  for (const title of titles) {
    const f = infos.get(title);
    if (!f || !usable(f) || seen.has(f.url)) continue;
    // The article's own lead image is trusted (article already matched by name);
    // every other photo must itself name the place.
    if (title !== leadTitle && !photoMentionsPlace(f, place)) continue;
    seen.add(f.url);
    found.push(toImage(f, place.nameTh));
    if (found.length >= MAX_PHOTOS) break;
  }
  return { images: found, wiki };
}

/** Photos found by the place's Thai name, then its English one. */
export async function photosByName(place: PlaceRecord): Promise<PlaceImage[]> {
  // The English field sometimes says "ไม่มี" (none).
  const english = /[a-z]/i.test(place.nameEn ?? '') && enTokens(place.nameEn).length > 0 ? place.nameEn : null;
  for (const name of [place.nameTh, english]) {
    if (!name || name.trim().length < 4) continue;
    const files = (await filesNamed(name, NAME_CANDIDATES)).filter((f) => usable(f) && photoIsHere(f, place));
    if (files.length > 0) return files.slice(0, MAX_PHOTOS).map((f) => toImage(f, place.nameTh));
  }
  return [];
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

  const byName = process.argv.includes('--by-name');

  const snapshot = JSON.parse(gunzipSync(readFileSync(OUT_PATH)).toString('utf8')) as PlacesSnapshot;
  const hasCoords = (p: PlaceRecord) => p.latitude !== null && p.longitude !== null;

  const completeness = (p: PlaceRecord) =>
    Math.min((p.descriptionTh ?? '').length, 600) / 600 +
    (p.openingHoursRaw ? 0.5 : 0) +
    (p.addressTh ? 0.3 : 0) +
    (p.phone || p.websiteUrl ? 0.2 : 0) +
    (p.nameEn ? 0.3 : 0);
  let pending = snapshot.places
    .filter((p) => hasCoords(p) && (!p.geoEnrichedAt || (byName && p.images.length === 0 && !p.photoSearchedAt)))
    .sort((a, b) => completeness(b) - completeness(a));
  if (process.argv.includes('--count')) {
    console.log(pending.length);
    return;
  }
  if (sample > 0) {
    pending = [...pending].sort(() => Math.random() - 0.5).slice(0, sample);
  }
  console.log(`[enrich] places=${snapshot.places.length} to-process=${pending.length}${sample ? ' (dry run)' : ''}`);
  // Nothing to look up: leave the file (and its date) alone, so there is nothing to commit.
  if (pending.length === 0) return;

  let cursor = 0;
  let withPhoto = 0;
  let withWiki = 0;
  let foundByName = 0;
  let updated = 0;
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
        const today = new Date().toISOString().slice(0, 10);
        // Places already looked up by position only need the search by name.
        const { images, wiki }: EnrichResult = place.geoEnrichedAt
          ? { images: [], wiki: null }
          : await enrichPlace(place);
        if (byName && images.length === 0 && place.images.length === 0) {
          images.push(...(await photosByName(place)));
          if (images.length > 0) foundByName += 1;
          place.photoSearchedAt = today;
        }
        if (images.length > 0) {
          const existing = new Set(place.images.map((i) => i.url));
          for (const img of images) if (!existing.has(img.url)) place.images.push(img);
          withPhoto += 1;
        }
        if (wiki) {
          place.wikipedia = { lang: wiki.lang, title: wiki.title, url: wiki.url, extract: wiki.extract };
          withWiki += 1;
        }
        place.geoEnrichedAt ??= today;
        updated += 1;
        if (sample) {
          console.log(
            `${place.nameTh} | photos=${images.length} wiki=${wiki ? wiki.title : '-'}` +
              (images[0] ? ` | ${images[0].credit ?? ''} | ${images[0].url}` : ''),
          );
        }
      } catch (error) {
        failed += 1;
        if (failed <= 5) console.warn(`[enrich] ${place.nameTh}: ${error instanceof Error ? error.message : error}`);
      }
      sincePersist += 1;
      if (!sample && updated > 0 && sincePersist >= CHECKPOINT_EVERY) {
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

  if (!sample && updated > 0) {
    snapshot.stats = { ...snapshot.stats, imagesFetched: snapshot.places.filter((p) => p.images.length > 0).length };
    save(snapshot);
  }
  console.log(
    `[enrich] processed=${cursor} photos=${withPhoto} (by name ${foundByName}) wiki=${withWiki} failed=${failed} in ${Math.round((Date.now() - started) / 1000)}s`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
