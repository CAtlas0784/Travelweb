/**
 * Builds src/data/events.json from the TAT activity dataset.
 * Usage: npm run data:events
 */

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import geo from '../src/data/geo.json';
import { fetchActivities, normalizeActivities } from '../src/lib/data-sources/providers/tat-events';
import { todayInThailand } from '../src/lib/dates';
import type { EventsSnapshot } from '../src/lib/data-sources/types';

async function main(): Promise<void> {
  const key = (name: string) => name.replace(/\s+/g, '');
  const slugs = new Map(geo.provinces.map((p) => [key(p.nameTh), p.slug]));
  const { rows, sourceUpdated } = await fetchActivities();
  const result = normalizeActivities(rows, todayInThailand(), (name) => slugs.get(key(name)) ?? null);
  const snapshot: EventsSnapshot = { generatedAt: new Date().toISOString(), sourceUpdated, ...result };
  writeFileSync(join(process.cwd(), 'src', 'data', 'events.json'), `${JSON.stringify(snapshot)}\n`, 'utf8');
  console.log(`[events] rows=${rows.length} dated=${result.dated.length} recurring=${result.recurring.length} source=${sourceUpdated}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
