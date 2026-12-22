/**
 * Builds src/data/markets.json: walking streets, weekend and night markets with
 * readable opening days, from our TAT places and OpenStreetMap (one request).
 * Usage: npm run data:markets
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';

import { marketsFromOsm, marketsFromPlaces, mergeMarkets, type Market, type OsmElement } from '../src/lib/markets/build';
import type { PlacesSnapshot } from '../src/lib/data-sources/types';

const DATA = join(process.cwd(), 'src', 'data');
const PATH = join(DATA, 'markets.json');
const QUERY = '[out:json][timeout:80];area["ISO3166-1"="TH"][admin_level=2]->.t;nwr["amenity"="marketplace"]["name"]["opening_hours"](area.t);out tags center;';

/** Public Overpass servers are often busy: try each, twice, with a pause. */
async function fetchOsm(): Promise<OsmElement[]> {
  const servers = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
  let last: unknown;
  for (const server of [...servers, ...servers]) {
    try {
      const response = await fetch(server, {
        method: 'POST',
        headers: { 'User-Agent': 'SiamAtlas-events/1.0 (student project)', 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(QUERY)}`,
        signal: AbortSignal.timeout(100_000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const body = (await response.json()) as { elements: OsmElement[]; remark?: string };
      // Overpass answers 200 with a remark when it ran out of time: the list is then partial.
      if (body.remark) throw new Error(body.remark);
      return body.elements;
    } catch (error) {
      last = error;
      await new Promise((resume) => setTimeout(resume, 10_000));
    }
  }
  throw last;
}

async function main(): Promise<void> {
  const { places } = JSON.parse(gunzipSync(readFileSync(join(DATA, 'places.json.gz'))).toString('utf8')) as PlacesSnapshot;
  const tat = marketsFromPlaces(places);
  const old = existsSync(PATH) ? (JSON.parse(readFileSync(PATH, 'utf8')) as { markets: Market[] }).markets : [];
  const before = old.filter((m) => m.source === 'osm');
  let osm: Market[];
  try {
    osm = marketsFromOsm(await fetchOsm(), places);
    if (osm.length < Math.max(20, before.length * 0.8)) throw new Error(`only ${osm.length} markets, had ${before.length}`);
  } catch (error) {
    osm = before;
    console.error(`[markets] OpenStreetMap unavailable, kept ${osm.length} from before: ${error instanceof Error ? error.message : error}`);
  }
  const markets = mergeMarkets(tat, osm);
  writeFileSync(PATH, `${JSON.stringify({ markets }, null, 0)}\n`, 'utf8');
  console.log(`[markets] tat=${tat.length} osm=${osm.length} total=${markets.length} provinces=${new Set(markets.map((m) => m.provinceSlug)).size}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
