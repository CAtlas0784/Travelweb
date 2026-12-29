import { beforeAll, describe, expect, it } from 'vitest';
import { recommend } from '@/lib/recommend';
import {
  getBrowserSnapshot,
  getPlatformCounts,
  listPlaces,
  setPlacesSnapshot,
} from '@/lib/data-sources/store';
import type { PlacesSnapshot } from '@/lib/data-sources/types';
import { buildPlan } from '@/lib/trip/planner';
import { parseTrip } from '@/lib/trip/request';

/** GitHub Pages visitors must get the same answers as visitors of the server build. */
const slugs = (places: Array<{ slug: string }>) => places.map((p) => p.slug);

function answers() {
  const trip = parseTrip(
    { province: 'chiang-mai', start: '2027-01-08', end: '2027-01-10', people: '2', budget: '9000', style: 'temple,mountain' },
    new Set(['chiang-mai']),
    '2026-12-29',
  );
  const plan = buildPlan(trip!);
  return {
    counts: getPlatformCounts(),
    lists: (['relevance', 'newest', 'name'] as const).map((sort) => slugs(listPlaces({ search: 'น้ำตก', sort, pageSize: 48 }).places)),
    // Free words found only deep in a long description can rank differently: that text is cut.
    picks: ['ทะเลเงียบ ๆ ภาคใต้', 'น้ำตก เชียงใหม่', 'ไปกับครอบครัว เด็กเล็ก'].map((q) =>
      recommend(q).recommendations.map((r) => [r.place.slug, r.reasons]),
    ),
    plan: [plan.trip, plan.budget, slugs(plan.spares)],
  };
}

describe('browser snapshot', () => {
  let json: string;
  let server: ReturnType<typeof answers>;
  beforeAll(() => {
    server = answers();
    json = JSON.stringify(getBrowserSnapshot());
    setPlacesSnapshot(JSON.parse(json) as PlacesSnapshot);
  });

  it('answers like the full dataset', () => {
    expect(answers()).toEqual(server);
  });

  it('stays small enough to download', () => {
    expect(Buffer.byteLength(json)).toBeLessThan(16_000_000);
  });
});
