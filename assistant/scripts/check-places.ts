/**
 * Asks TAT's catalog whether its place list changed, and merges it if it did.
 *
 * Normally this is one small request that finds nothing and writes nothing. When the
 * file did change (about once a year), it is downloaded and merged: photos and summaries
 * we already have are kept, and new places are left for `npm run data:enrich`.
 * If TAT does not answer, or the file looks incomplete, the snapshot is left as it is.
 *
 * Usage: npm run data:check               (only downloads when the catalog changed)
 *        npm run data:check -- --force    (downloads and merges anyway)
 */

import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { join } from 'node:path';

import geo from '../src/data/geo.json';
import { packageShow, pickResource } from '../src/lib/data-sources/adapters/ckan';
import { mergePlaces } from '../src/lib/data-sources/merge-places';
import { createTatCatalogProvider, TAT_CKAN_BASE, TAT_DATASET_ID } from '../src/lib/data-sources/providers/tat-catalog';
import { DATA_SOURCE_REGISTRY } from '../src/lib/data-sources/registry';
import type { PlacesSnapshot } from '../src/lib/data-sources/types';

const PATH = join(process.cwd(), 'src', 'data', 'places.json.gz');
const force = process.argv.includes('--force');

/** `::warning::` shows on the GitHub Actions run page. */
const warn = (message: string) => console.log(`::warning::${message}`);

async function catalogVersion(): Promise<string> {
  const pkg = await packageShow(TAT_CKAN_BASE, TAT_DATASET_ID);
  const file = pickResource(pkg, 'json');
  if (!file?.url) throw new Error('the dataset has no JSON file');
  return [file.id, file.last_modified ?? '', file.size ?? '', pkg.metadata_modified ?? ''].join('|');
}

async function main(): Promise<void> {
  const snapshot = JSON.parse(gunzipSync(readFileSync(PATH)).toString('utf8')) as PlacesSnapshot;

  let version: string;
  try {
    version = await catalogVersion();
  } catch (error) {
    warn(`TAT did not answer, the place list stays as it is: ${error instanceof Error ? error.message : error}`);
    return;
  }
  if (!force && version === snapshot.placesVersion) {
    console.log(`[check] no change at TAT (${snapshot.places.length} places)`);
    return;
  }
  console.log(`[check] TAT's catalog changed: ${snapshot.placesVersion ?? '(never recorded)'} -> ${version}`);

  const key = (name: string) => name.replace(/\s+/g, '');
  const provinces = new Map(geo.provinces.map((p) => [key(p.nameTh), p.slug]));
  const provider = createTatCatalogProvider({ resolveProvinceSlug: (name) => provinces.get(key(name)) ?? null });

  let result;
  try {
    result = await provider.load();
  } catch (error) {
    warn(`The TAT file could not be read, the place list stays as it is: ${error instanceof Error ? error.message : error}`);
    return;
  }
  if (result.kind !== 'places') throw new Error('unexpected provider result kind');

  // Throws (and fails the run, so somebody looks) if the file looks incomplete.
  const merged = mergePlaces(snapshot.places, result.places);
  const unmatchedProvince = result.unmatchedProvince ?? 0;
  const next: PlacesSnapshot = {
    ...snapshot,
    generatedAt: new Date().toISOString(),
    placesVersion: version,
    sources: DATA_SOURCE_REGISTRY.filter((s) => s.status === 'active'),
    categories: result.categories,
    places: merged.places,
    stats: {
      ...snapshot.stats,
      fetched: merged.places.length + unmatchedProvince,
      normalized: merged.places.length,
      unmatchedProvince,
      providerError: undefined,
    },
  };
  writeFileSync(`${PATH}.tmp`, gzipSync(JSON.stringify(next), { level: 9 }));
  renameSync(`${PATH}.tmp`, PATH);
  console.log(
    `[check] places ${snapshot.places.length} -> ${merged.places.length}: ${merged.added.length} new, ` +
      `${merged.changed} changed, ${merged.removed} removed`,
  );
  for (const place of merged.added.slice(0, 20)) console.log(`   new: ${place.nameTh} (${place.provinceSlug ?? '-'})`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
