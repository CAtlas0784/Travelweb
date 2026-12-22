import { describe, expect, it } from 'vitest';
import geo from '@/data/geo.json';
import { normalizeStays, type TatStay } from '@/lib/data-sources/providers/tat-stays';
import { tripBudget } from '@/lib/trip/budget';
import { entryFee, entryFeeText } from '@/lib/trip/fees';
import { buildPlan } from '@/lib/trip/planner';
import { parseTrip, tripHref, type TripRequest } from '@/lib/trip/request';

const slugs = new Set(geo.provinces.map((p) => p.slug));
const parse = (query: string) => parseTrip(Object.fromEntries(new URLSearchParams(query)), slugs, '2026-12-23');
const trip = (query: string): TripRequest => {
  const result = parse(query);
  if (!result) throw new Error('no trip');
  return result;
};

describe('trip request', () => {
  it('needs a real province and repairs bad input', () => {
    expect(parse('province=atlantis')).toBeNull();
    const t = trip('province=chiang-mai&start=2027-01-10&end=2027-01-08&people=999&budget=-5&style=sea,hack&stay=abc');
    expect(t).toMatchObject({ start: '2027-01-08', end: '2027-01-10', people: 20, budget: null, styles: ['sea'], stay: null });
  });
  it('defaults to the coming weekend and caps the length at 7 days', () => {
    expect(trip('province=trat')).toMatchObject({ start: '2026-12-26', end: '2026-12-27' });
    expect(trip('province=trat&start=2027-01-01&end=2027-03-01').end).toBe('2027-01-07');
  });
});

describe('fees and budget', () => {
  it('never treats an unknown fee as free', () => {
    expect(entryFee(null)).toBeNull();
    expect(entryFee('ติดต่อสถานที่')).toBeNull();
    expect(entryFee('0')).toBe(0);
    expect(entryFeeText('50')).toBe('ค่าเข้า 50 บาท');
  });
  it('adds up every line and reports unknown fees', () => {
    const t = trip('province=nan&start=2027-01-08&end=2027-01-10&people=3&budget=20000&food=300&move=500&travel=1000');
    const b = tripBudget(t, { low: 500, high: 800 }, [{ admissionRaw: '50' }, { admissionRaw: null }]);
    // stay 800×2 rooms×2 nights + food 300×3×3 + car 500×1×3 + entry 50×3 + travel 1000×3
    expect(b.total).toBe(3200 + 2700 + 1500 + 150 + 3000);
    expect(b.left).toBe(20000 - b.total);
    expect(b.unknownFees).toBe(1);
  });
  it('uses the low rate outside November–April', () => {
    const t = trip('province=nan&start=2027-06-08&end=2027-06-09&people=2');
    expect(tripBudget(t, { low: 500, high: 800 }, []).lines[0].amount).toBe(500);
  });
});

describe('planner', () => {
  it('fills every day with real, nearby, unrepeated places and a stay', () => {
    const plan = buildPlan(trip('province=chiang-mai&start=2027-01-08&end=2027-01-10&budget=9000&style=temple,mountain'));
    expect(plan.days).toHaveLength(3);
    const stops = plan.days.flatMap((d) => d.stops);
    expect(stops.length).toBeGreaterThanOrEqual(6);
    expect(new Set(stops.map((s) => s.place.slug)).size).toBe(stops.length);
    expect(stops.every((s) => s.place.provinceSlug === 'chiang-mai')).toBe(true);
    expect(stops.every((s) => (s.kmFromPrevious ?? 0) <= 70)).toBe(true);
    expect(plan.stay).not.toBeNull();
    expect(plan.days[0].events.map((e) => e.id)).toContain('chiang-mai-winter-fair-2027');
  });
  it('reopens a shared link as exactly the same plan', () => {
    const first = buildPlan(trip('province=krabi&start=2027-02-05&end=2027-02-06&budget=8000&style=sea'));
    const query = tripHref(first.trip).split('?')[1];
    const again = buildPlan(trip(query));
    expect(again.trip).toEqual(first.trip);
    expect(again.budget.total).toBe(first.budget.total);
  });
  it('plans a day trip without a stay, and works in every province', () => {
    expect(buildPlan(trip('province=trat&start=2027-01-02&end=2027-01-02')).stay).toBeNull();
    for (const slug of slugs) {
      const plan = buildPlan(trip(`province=${slug}&start=2027-01-02&end=2027-01-03`));
      expect(plan.days.some((d) => d.stops.length > 0), slug).toBe(true);
      expect(plan.stay, slug).not.toBeNull();
    }
  });
  it('drops slugs that do not exist', () => {
    const plan = buildPlan(trip('province=trat&start=2027-01-02&end=2027-01-02&d=not-a-real-place'));
    expect(plan.days[0].stops).toHaveLength(0);
  });
});

describe('stay records', () => {
  const row = (over: Partial<TatStay>): TatStay => ({
    ACC_ID: '1', ACC_NAME_TH: 'บ้านสวน', ACC_STATUS: 1, ACC_LOW_RATE: 500, ACC_HIGH_RATE: 900,
    ACC_LOCATION: '18.7, 98.9', ACC_UPDATED_DATE: '2025-01-01T00:00:00Z', PROVINCE_NAME_TH: 'เชียงใหม่', ...over,
  });
  const run = (rows: TatStay[]) => normalizeStays(rows, () => 'chiang-mai');
  it('keeps only open, recent, priced records', () => {
    expect(run([row({})])).toHaveLength(1);
    expect(run([row({ ACC_STATUS: 3 })])).toHaveLength(0);
    expect(run([row({ ACC_UPDATED_DATE: '2019-01-01' })])).toHaveLength(0);
    expect(run([row({ ACC_LOW_RATE: 0, ACC_HIGH_RATE: null })])).toHaveLength(0);
  });
  it('drops coordinates outside Thailand but keeps the stay', () => {
    expect(run([row({ ACC_LOCATION: '98.9, 18.7' })])[0]).toMatchObject({ lat: null, lng: null });
  });
});
