/**
 * Image enrichment ETL: fetches freely-licensed photos for places from
 * Wikimedia Commons and writes them into the committed snapshot.
 *
 * - Source: commons.wikimedia.org action API (no key, per-file licenses
 *   such as CC BY-SA are carried into the image credit string).
 * - Relevance guard: the file title (or its description) must contain the
 *   place's full name — otherwise a park named "Mae Wong" would get a bird
 *   photo that merely mentions Mae Wong. Map/logo/flag/sign files are
 *   blacklisted. English name searched first (better Commons coverage),
 *   Thai name as fallback. Only places that actually get a relevant hit
 *   receive an image; no placeholders, no invented photos.
 * - Politeness: descriptive User-Agent, concurrency 2, idempotent (places
 *   that already have an image are skipped), failures never abort the run.
 *
 * Usage: npm run data:images
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { join } from 'node:path';

import { fetchForPlace, thaiDistinctive } from '../src/lib/data-sources/image-search';
import type { PlacesSnapshot } from '../src/lib/data-sources/types';

const OUT_PATH = join(process.cwd(), 'src', 'data', 'places.json.gz');
const CONCURRENCY = 2;

async function main(): Promise<void> {
  const startedAt = Date.now();
  const raw = readFileSync(OUT_PATH);
  const snapshot = JSON.parse(gunzipSync(raw).toString('utf8')) as PlacesSnapshot;

  const pending = snapshot.places.filter((p) => p.images.length === 0);
  console.log(
    `[images] places=${snapshot.places.length} already-imaged=${snapshot.places.length - pending.length} to-query=${pending.length}`,
  );

  let cursor = 0;
  let found = 0;
  let failed = 0;

  async function worker(id: number): Promise<void> {
    while (cursor < pending.length) {
      const place = pending[cursor++];
      try {
        const image = await fetchForPlace({ nameTh: place.nameTh, nameEn: place.nameEn });
        void thaiDistinctive;
        if (image) {
          place.images.push({ ...image, alt: image.alt || place.nameTh });
          found += 1;
        }
      } catch (error) {
        failed += 1;
        if (failed <= 5) {
          console.warn(
            `[worker-${id}] ${place.nameTh}: ${error instanceof Error ? error.message : error}`,
          );
        }
      }
      if ((cursor & 63) === 0) {
        console.log(`[progress] ${cursor}/${pending.length} found=${found} failed=${failed}`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, (_, i) => worker(i + 1)));

  snapshot.generatedAt = new Date().toISOString();
  snapshot.stats = {
    ...snapshot.stats,
    imagesFetched: found,
    imagesFailed: failed,
  };

  writeFileSync(OUT_PATH, gzipSync(JSON.stringify(snapshot), { level: 9 }), 'utf8');
  console.log(
    `[images] done in ${Math.round((Date.now() - startedAt) / 1000)}s — places with images: ${snapshot.places.filter((p) => p.images.length > 0).length}/${snapshot.places.length} (failed queries: ${failed})`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
