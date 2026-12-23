/**
 * Refreshes src/data/events-live.json from the self-updating event sources.
 * Runs twice a day on GitHub (.github/workflows/update-events.yml).
 *
 * A source that fails, or suddenly returns far fewer events than last time
 * (usually a changed page layout), keeps its previous list instead of wiping it.
 *
 * Usage: npm run data:events:live [-- <source> …]
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import geo from '../src/data/geo.json';
import { todayInThailand } from '../src/lib/dates';
import { fetchAllThaiEvent, fetchEventpop, fetchMculture, fetchTatFestival } from '../src/lib/data-sources/providers/live-events';
import { fetchProvinceNews } from '../src/lib/data-sources/providers/province-news';
import type { EventRecord, LiveEventsSnapshot } from '../src/lib/data-sources/types';

const PATH = join(process.cwd(), 'src', 'data', 'events-live.json');

async function main(): Promise<void> {
  const today = todayInThailand();
  const key = (name: string) => name.replace(/\s+|^จังหวัด/g, '');
  const slugs = new Map(geo.provinces.flatMap((p) => [[key(p.nameTh), p.slug], [key(p.nameEn.toLowerCase()), p.slug]] as const));
  const resolve = (name: string) => slugs.get(key(name)) ?? slugs.get(key(name.toLowerCase())) ?? null;
  const previous: LiveEventsSnapshot = existsSync(PATH)
    ? (JSON.parse(readFileSync(PATH, 'utf8')) as LiveEventsSnapshot)
    : { sources: {} };

  const next: LiveEventsSnapshot = { sources: { ...previous.sources } };
  let failures = 0;
  const sources: Record<string, () => Promise<EventRecord[]>> = {
    mculture: () => fetchMculture(today, resolve),
    tatfestival: () => fetchTatFestival(today, resolve),
    allthaievent: () => fetchAllThaiEvent(today, resolve),
    eventpop: () => fetchEventpop(today, resolve),
    provinces: () => fetchProvinceNews(today, geo.provinces.map((p) => p.slug)),
  };
  const only = process.argv.slice(2);
  const wanted = Object.entries(sources).filter(([name]) => only.length === 0 || only.includes(name));
  for (const [name, load] of wanted) {
    const before = (previous.sources[name]?.events ?? []).filter((e) => e.end >= today);
    try {
      const found = await load();
      // Offices push old headlines off the page before the event is over: keep those.
      if (name === 'provinces') found.push(...before.filter((e) => !found.some((f) => f.id === e.id)));
      const events = found.sort((a, b) => a.start.localeCompare(b.start) || a.id.localeCompare(b.id));
      if (events.length === 0 || (before.length >= 10 && events.length < before.length / 2)) {
        throw new Error(`only ${events.length} events, had ${before.length}`);
      }
      const known = new Set(before.map((e) => e.id));
      next.sources[name] = { checkedAt: new Date().toISOString(), events };
      // After each source, so a later one that hangs cannot lose this one.
      writeFileSync(PATH, `${JSON.stringify(next, null, 1)}\n`, 'utf8');
      console.log(`[events] ${name}: ${events.length} upcoming, ${events.filter((e) => !known.has(e.id)).length} new`);
    } catch (error) {
      failures += 1;
      console.error(`[events] ${name} kept as it was (${before.length} upcoming): ${error instanceof Error ? error.message : error}`);
    }
  }
  // Every source down at once is worth a red run; one is not.
  if (failures === wanted.length) process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
