/**
 * Run by update-events.yml on freshly fetched files before they are committed.
 * Only rules true of any valid data belong here: a test naming a real event would
 * stop every update the day its organiser renames it.
 */

import { describe, expect, it } from 'vitest';
import live from '@/data/events-live.json';
import marketData from '@/data/markets.json';
import type { LiveEventsSnapshot } from '@/lib/data-sources/types';

describe('fetched data', () => {
  it('has complete, linked, correctly dated events', () => {
    const events = Object.values((live as unknown as LiveEventsSnapshot).sources).flatMap((s) => s.events);
    expect(events.length).toBeGreaterThan(20);
    for (const e of events) {
      expect(e.nameTh.length).toBeGreaterThan(1);
      expect(e.url).toMatch(/^https:\/\//);
      expect(e.start <= e.end && /^\d{4}-\d{2}-\d{2}$/.test(e.start)).toBe(true);
      expect(e.provinceSlug).toBeTruthy();
    }
  });
  it('has markets on every weekday', () => {
    for (let day = 0; day < 7; day++) expect(marketData.markets.filter((m) => m.days.includes(day)).length).toBeGreaterThan(5);
  });
});
