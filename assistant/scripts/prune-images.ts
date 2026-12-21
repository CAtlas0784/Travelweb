/**
 * Re-checks every photo already in the snapshot against the current relevance
 * rule (the file itself must name the place — see commons-lib.photoMentionsPlace)
 * and removes the ones that fail. Fixes photos that were attached only because
 * they were geotagged near a place (e.g. an energy-drink photo on a museum).
 *
 * Usage: node --import tsx scripts/prune-images.ts            (writes the snapshot)
 *        node --import tsx scripts/prune-images.ts --dry-run  (report only)
 */

import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { join } from 'node:path';

import type { PlacesSnapshot } from '../src/lib/data-sources/types';
import { fileInfos, photoMentionsPlace, type FileInfo } from './commons-lib';

const PATH = join(process.cwd(), 'src', 'data', 'places.json.gz');
const dryRun = process.argv.includes('--dry-run');
const BATCH = 40;

const snapshot = JSON.parse(gunzipSync(readFileSync(PATH)).toString('utf8')) as PlacesSnapshot;

/** Commons file title is the last "(File:...)" in the credit string. */
function fileTitle(credit: string | null): string | null {
  const match = credit?.match(/\((File:[\s\S]+)\)\s*$/);
  return match ? match[1] : null;
}

async function main(): Promise<void> {
  const titles = new Set<string>();
  for (const place of snapshot.places) {
    for (const image of place.images) {
      const t = fileTitle(image.credit);
      if (t) titles.add(t);
    }
  }
  console.log(`[prune] places with photos=${snapshot.places.filter((p) => p.images.length).length} files=${titles.size}`);

  // Batches are capped by encoded URL length (Thai titles expand ~9x; the API
  // answers HTTP 414 past a few KB) as well as by count.
  const batches: string[][] = [];
  let current: string[] = [];
  let length = 0;
  for (const title of titles) {
    const cost = encodeURIComponent(title).length + 3;
    if (current.length >= BATCH || length + cost > 5500) {
      batches.push(current);
      current = [];
      length = 0;
    }
    current.push(title);
    length += cost;
  }
  if (current.length > 0) batches.push(current);

  const infos = new Map<string, FileInfo>();
  for (const [index, batch] of batches.entries()) {
    for (const [k, v] of await fileInfos(batch)) infos.set(k, v);
    if (index % 10 === 0) console.log(`[prune] batch ${index + 1}/${batches.length}`);
  }

  let removed = 0;
  let unknown = 0;
  const examples: string[] = [];
  for (const place of snapshot.places) {
    const keep = place.images.filter((image) => {
      const t = fileTitle(image.credit);
      const info = t ? infos.get(t) : undefined;
      if (!info) {
        unknown += 1;
        return true; // cannot verify (API gap): leave untouched rather than guess
      }
      if (photoMentionsPlace(info, place)) return true;
      if (examples.length < 8) examples.push(`${place.nameTh}  ✗  ${t}`);
      return false;
    });
    removed += place.images.length - keep.length;
    place.images = keep;
  }

  const after = snapshot.places.filter((p) => p.images.length).length;
  console.log(`[prune] removed ${removed} photos (could not verify ${unknown}); places with photo now ${after}`);
  for (const line of examples) console.log('   e.g.', line);

  if (!dryRun && removed > 0) {
    snapshot.stats = { ...snapshot.stats, imagesFetched: after };
    writeFileSync(`${PATH}.tmp`, gzipSync(JSON.stringify(snapshot), { level: 9 }));
    renameSync(`${PATH}.tmp`, PATH);
    console.log('[prune] snapshot written');
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
