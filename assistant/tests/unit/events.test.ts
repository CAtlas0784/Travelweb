import { describe, expect, it } from 'vitest';
import { formatThaiRange, isIsoDate, todayInThailand } from '@/lib/dates';
import { getRecurringEvents, getUpcomingEvents } from '@/lib/data-sources/events-store';
import { editionlessName, normalizeActivities, type TatActivity } from '@/lib/data-sources/providers/tat-events';
import curated from '@/data/events-curated.json';
import geo from '@/data/geo.json';

const row = (over: Partial<TatActivity>): TatActivity => ({
  SYSTEMPREVIOUSVERSIONID: Math.random().toString(),
  NAME: 'งานกินปลาทูแม่กลอง ครั้งที่ 1',
  STARTDATE: '2023-12-10',
  ENDDATE: '2023-12-20',
  PROVINCE: 'สมุทรสงคราม',
  ...over,
});

describe('dates', () => {
  it('uses the Thai calendar day, not UTC', () => {
    expect(todayInThailand(new Date('2026-12-31T17:30:00Z'))).toBe('2027-01-01');
  });
  it('formats ranges across months and years in the Buddhist era', () => {
    expect(formatThaiRange('2026-12-27', '2026-12-31')).toBe('27–31 ธ.ค. 2569');
    expect(formatThaiRange('2026-12-26', '2027-01-06')).toBe('26 ธ.ค. 2569 – 6 ม.ค. 2570');
    expect(isIsoDate('2027-02-30')).toBe(false);
  });
});

describe('upcoming events', () => {
  it('keeps an event through its last day and drops it the day after', () => {
    // By name: which source's id wins changes as sources come and go.
    const listed = (day: string) => getUpcomingEvents({}, day).some((e) => /phayao origins/i.test(e.nameTh)); // 29–31 Dec
    expect(listed('2026-12-31')).toBe(true);
    expect(listed('2027-01-01')).toBe(false);
  });
  it('matches every month an event touches, across new year', () => {
    const jan = getUpcomingEvents({ month: 1 }, '2026-12-23');
    expect(jan.some((e) => /korat countdown/i.test(e.nameTh))).toBe(true); // 24 Dec – 4 Jan
    expect(jan.some((e) => /phayao origins/i.test(e.nameTh))).toBe(false);
  });
  it('curated entries all carry a source link, valid dates and a real province', () => {
    const provinces = new Set(geo.provinces.map((p) => p.slug));
    for (const e of curated) {
      expect(e.url).toMatch(/^https:\/\//);
      expect(isIsoDate(e.start) && isIsoDate(e.end) && e.start <= e.end).toBe(true);
      expect(provinces.has(e.provinceSlug)).toBe(true);
    }
  });
});

describe('yearly events', () => {
  it('needs three different years including a recent one', () => {
    const editions = [2023, 2024, 2025].map((y, i) =>
      row({ NAME: `งานกินปลาทูแม่กลอง ครั้งที่ ${i + 1} ประจำปี ${y + 543}`, STARTDATE: `${y}-12-10`, ENDDATE: `${y}-12-20` }),
    );
    const run = (rows: TatActivity[]) => normalizeActivities(rows, '2026-12-23', () => 'samut-songkhram').recurring;
    expect(run(editions)).toHaveLength(1);
    expect(run(editions)[0]).toMatchObject({ month: 12, years: [2023, 2024, 2025] });
    expect(run(editions.slice(0, 2))).toHaveLength(0);
  });
  it('treats yearly editions as the same name', () => {
    expect(editionlessName('งานกาชาด ครั้งที่ 5 ประจำปี 2568')).toBe(editionlessName('งานกาชาด ประจำปี ๒๕๖๙'));
  });
  it('late in the month hides ones that were already over by then last time', () => {
    for (const e of getRecurringEvents([12], undefined, 200, '2026-12-23')) {
      expect(e.lastEnd.slice(5) >= '12-23' || e.lastEnd.slice(0, 4) > e.lastStart.slice(0, 4)).toBe(true);
    }
  });
});
