/**
 * Event queries. "Upcoming" is decided at request time against today's date in
 * Thailand, so finished events drop off by themselves without a rebuild.
 */

import curatedJson from '@/data/events-curated.json';
import eventsJson from '@/data/events.json';
import { todayInThailand } from '@/lib/dates';
import { editionlessName } from './providers/tat-events';
import type { EventRecord, EventsSnapshot, RecurringEvent } from './types';

const snapshot = eventsJson as unknown as EventsSnapshot;
const curated = curatedJson as unknown as EventRecord[];

export const eventsSourceUpdated = snapshot.sourceUpdated;

export interface EventFilters {
  provinceSlug?: string;
  /** Overlaps this range (inclusive). */
  from?: string;
  to?: string;
  /** Calendar month 1–12. */
  month?: number;
  limit?: number;
}

function touchesMonth(event: EventRecord, month: number): boolean {
  let [year, m] = event.start.split('-').map(Number);
  const [endYear, endMonth] = event.end.split('-').map(Number);
  while (year < endYear || (year === endYear && m <= endMonth)) {
    if (m === month) return true;
    m += 1;
    if (m > 12) {
      m = 1;
      year += 1;
    }
  }
  return false;
}

/** Dated events that have not ended, soonest first. */
export function getUpcomingEvents(filters: EventFilters = {}, today = todayInThailand()): EventRecord[] {
  return [...curated, ...snapshot.dated]
    .filter((e) => e.end >= today)
    .filter((e) => !filters.provinceSlug || e.provinceSlug === filters.provinceSlug)
    .filter((e) => !filters.from || e.end >= filters.from)
    .filter((e) => !filters.to || e.start <= filters.to)
    .filter((e) => !filters.month || touchesMonth(e, filters.month))
    .sort((a, b) => sortKey(a, today).localeCompare(sortKey(b, today)) || a.end.localeCompare(b.end))
    .slice(0, filters.limit ?? 200);
}

/** Already-running events count as "today", then the ones ending first lead. */
function sortKey(event: EventRecord, today: string): string {
  return event.start < today ? today : event.start;
}

/**
 * Yearly events that usually fall in the given months, minus those already
 * listed with a real date. Callers must label them as unconfirmed.
 */
export function getRecurringEvents(
  months: number[],
  provinceSlug?: string,
  limit = 60,
  today = todayInThailand(),
): RecurringEvent[] {
  const thisMonth = Number(today.slice(5, 7));
  const datedKeys = new Set(
    [...curated, ...snapshot.dated].map((e) => `${editionlessName(e.nameTh)}|${e.provinceSlug}`),
  );
  return snapshot.recurring
    .filter((e) => months.includes(e.month))
    // Late in the month, skip ones that had already finished by now last time.
    .filter((e) => e.month !== thisMonth || e.lastEnd.slice(5) >= today.slice(5) || e.lastEnd.slice(0, 4) > e.lastStart.slice(0, 4))
    .filter((e) => !provinceSlug || e.provinceSlug === provinceSlug)
    .filter((e) => !datedKeys.has(`${editionlessName(e.nameTh)}|${e.provinceSlug}`))
    .slice(0, limit);
}
