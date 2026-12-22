/**
 * Builds src/data/stays.json.gz from the TAT accommodation dataset.
 * Usage: npm run data:stays
 */

import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

import geo from '../src/data/geo.json';
import { fetchStays, normalizeStays } from '../src/lib/data-sources/providers/tat-stays';

async function main(): Promise<void> {
  const key = (name: string) => name.replace(/\s+/g, '');
  const slugs = new Map(geo.provinces.map((p) => [key(p.nameTh), p.slug]));
  const rows = await fetchStays();
  const stays = normalizeStays(rows, (name) => slugs.get(key(name)) ?? null);
  const body = gzipSync(JSON.stringify({ generatedAt: new Date().toISOString(), stays }), { level: 9 });
  writeFileSync(join(process.cwd(), 'src', 'data', 'stays.json.gz'), body);
  const provinces = new Set(stays.map((s) => s.provinceSlug)).size;
  console.log(
    `[stays] rows=${rows.length} kept=${stays.length} withCoords=${stays.filter((s) => s.lat !== null).length} provinces=${provinces} size=${Math.round(body.length / 1024)}KB`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
