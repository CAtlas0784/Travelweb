/**
 * Build-time ETL for the geography snapshot (src/data/geo.json): regions,
 * provinces and districts with their provenance. No SQL, no persistence layer.
 *
 * Usage:
 *   npm run data:refresh
 *
 * That command then runs scripts/check-places.ts, which merges TAT's places
 * into src/data/places.json.gz and keeps the photos and summaries found so far.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { createThaiGeographyProvider } from '../src/lib/data-sources/providers/thai-geography';
import { DATA_SOURCE_REGISTRY } from '../src/lib/data-sources/registry';
import type { GeoSnapshot } from '../src/lib/data-sources/types';

const OUT_DIR = join(process.cwd(), 'src', 'data');

async function main(): Promise<void> {
  const startedAt = Date.now();
  mkdirSync(OUT_DIR, { recursive: true });

  // ----- Geo hierarchy -----
  const geoProvider = createThaiGeographyProvider();
  const geo = await geoProvider.load();
  if (geo.kind !== 'geo') throw new Error('unexpected provider result kind');

  const geoInfo = DATA_SOURCE_REGISTRY.find((s) => s.slug === geoProvider.slug)!;
  const geoSnapshot: GeoSnapshot = {
    generatedAt: new Date().toISOString(),
    source: {
      slug: geoProvider.slug,
      name: geoInfo.name,
      homepageUrl: geoInfo.homepageUrl,
      license: geoInfo.license,
      attribution: geoInfo.attribution,
    },
    regions: geo.regions,
    provinces: geo.provinces,
    districts: geo.districts,
  };
  writeFileSync(join(OUT_DIR, 'geo.json'), JSON.stringify(geoSnapshot), 'utf8');
  console.log(
    `[geo] regions=${geoSnapshot.regions.length} provinces=${geoSnapshot.provinces.length} districts=${geoSnapshot.districts.length}`,
  );
  console.log(`[etl] done in ${Date.now() - startedAt}ms → src/data/geo.json`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
