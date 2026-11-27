/**
 * Build-time ETL: runs the verified providers and writes the committed
 * snapshots (src/data/geo.json + src/data/places.json) that the app reads
 * at runtime. This is the database-free replacement for the previous
 * sync-runner: no SQL, no persistence layer — just normalized JSON with
 * per-record provenance.
 *
 * Usage:
 *   npm run data:refresh
 *
 * Provider failures never abort the other source: if TAT fails, the geo
 * snapshot is still written and the failure is recorded in the stats, so
 * the site stays honest about what it has.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

import { createThaiGeographyProvider } from '../src/lib/data-sources/providers/thai-geography';
import { createTatCatalogProvider } from '../src/lib/data-sources/providers/tat-catalog';
import { DATA_SOURCE_REGISTRY } from '../src/lib/data-sources/registry';
import type { GeoSnapshot, PlacesSnapshot } from '../src/lib/data-sources/types';

const OUT_DIR = join(process.cwd(), 'src', 'data');

function normalizeThaiName(name: string): string {
  return name.replace(/\s+/g, '').trim();
}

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

  // ----- Places (TAT) -----
  
  let placesSnapshot: PlacesSnapshot;
  try {
    const provinceSlugByThaiName = new Map<string, string>();
    for (const province of geoSnapshot.provinces) {
      provinceSlugByThaiName.set(normalizeThaiName(province.nameTh), province.slug);
    }

    const tatProvider = createTatCatalogProvider({
      resolveProvinceSlug: (name) => provinceSlugByThaiName.get(normalizeThaiName(name)) ?? null,
    });
    const result = await tatProvider.load();
    if (result.kind !== 'places') throw new Error('unexpected provider result kind');

    placesSnapshot = {
      generatedAt: new Date().toISOString(),
      sources: DATA_SOURCE_REGISTRY.filter((s) => s.status === 'active'),
      categories: result.categories,
      places: result.places,
      stats: {
        fetched: result.places.length + (result.unmatchedProvince ?? 0),
        normalized: result.places.length,
        unmatchedProvince: result.unmatchedProvince ?? 0,
      },
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[tat] provider failed — snapshot will contain zero places: ${message}`);
    placesSnapshot = {
      generatedAt: new Date().toISOString(),
      sources: DATA_SOURCE_REGISTRY.filter((s) => s.status === 'active'),
      categories: [],
      places: [],
      stats: { fetched: 0, normalized: 0, unmatchedProvince: 0, providerError: message },
    };
  }

  writeFileSync(join(OUT_DIR, 'places.json.gz'), gzipSync(JSON.stringify(placesSnapshot), { level: 9 }), 'utf8');
  console.log(
    `[tat] places=${placesSnapshot.places.length} categories=${placesSnapshot.categories.length} stats=${JSON.stringify(
      placesSnapshot.stats,
    )}`,
  );
  console.log(`[etl] done in ${Date.now() - startedAt}ms → src/data/{geo,places.json.gz}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
