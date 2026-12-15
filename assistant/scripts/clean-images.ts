/**
 * One-off/idempotent cleanup: drops photos attached to several unrelated
 * places (see src/lib/data-sources/image-clean.ts) from the committed snapshot.
 *
 * Usage: node --import tsx scripts/clean-images.ts
 */

import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { join } from 'node:path';

import { removeAmbiguousImages } from '../src/lib/data-sources/image-clean';
import type { PlacesSnapshot } from '../src/lib/data-sources/types';

const PATH = join(process.cwd(), 'src', 'data', 'places.json.gz');
const snapshot = JSON.parse(gunzipSync(readFileSync(PATH)).toString('utf8')) as PlacesSnapshot;

const before = snapshot.places.filter((p) => p.images.length > 0).length;
const removed = removeAmbiguousImages(snapshot.places);
const after = snapshot.places.filter((p) => p.images.length > 0).length;

if (removed > 0) {
  snapshot.stats = { ...snapshot.stats, imagesFetched: after };
  writeFileSync(`${PATH}.tmp`, gzipSync(JSON.stringify(snapshot), { level: 9 }));
  renameSync(`${PATH}.tmp`, PATH);
}
console.log(`[clean-images] removed ${removed} attachments; places with photo ${before} -> ${after}`);
