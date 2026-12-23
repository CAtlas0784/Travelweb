/**
 * Event queries. "Upcoming" is decided at request time against today's date in
 * Thailand, so finished events drop off by themselves without a rebuild.
 */

import { after } from 'next/server';
import curatedJson from '@/data/events-curated.json';
import liveJson from '@/data/events-live.json';
import eventsJson from '@/data/events.json';
import geoJson from '@/data/geo.json';
import { todayInThailand } from '@/lib/dates';
import { mergeEvents } from './merge-events';
import { fetchMculture } from './providers/live-events';
import { editionlessName } from './providers/tat-events';
import type { EventRecord, EventsSnapshot, LiveEventsSnapshot, RecurringEvent } from './types';

const snapshot = eventsJson as unknown as EventsSnapshot;
const live = liveJson as unknown as LiveEventsSnapshot;
const provinceNames = new Map(geoJson.provinces.map((p) => [p.slug, p.nameTh]));
const slugByName = new Map(geoJson.provinces.map((p) => [p.nameTh.replace(/\s+/g, ''), p.slug]));

const bySource = (name: string) => live.sources[name]?.events ?? [];

/** Official first: the first list to mention an event decides its dates and link. */
function combine(ministry: EventRecord[]): EventRecord[] {
  return mergeEvents(
    [ministry, bySource('allthaievent'), bySource('eventpop'), bySource('provinces'), curatedJson as unknown as EventRecord[], snapshot.dated],
    provinceNames,
  );
}

let dated = combine(bySource('mculture'));
let checkedAt = Object.values(live.sources)
  .map((s) => s.checkedAt)
  .sort()
  .at(-1);
let asked = 0;
/** Outcome of the site's own last call to the Ministry, for /api/health. */
let ministryStatus: { triedAt: string | null; ok: boolean | null; detail: string } = { triedAt: null, ok: null, detail: 'not asked yet' };
export const getMinistryStatus = () => ministryStatus;

/**
 * Asks the Ministry of Culture's API for its current list, at most every ten
 * minutes per server and hourly overall (Next's fetch cache). A cached answer is
 * ready at once and used for this page; a slow one finishes after the page has
 * been sent and serves the next visitor. On failure the committed list stays.
 */
export async function refreshEvents(maxWaitMs = 800): Promise<void> {
  if (Date.now() - asked < 600_000) return;
  asked = Date.now();
  const job = askMinistry();
  after(() => job);
  await Promise.race([job, new Promise((resume) => setTimeout(resume, maxWaitMs))]);
}

async function askMinistry(): Promise<void> {
  const started = Date.now();
  const triedAt = new Date(started).toISOString();
  let answeredAt: string | null = null;
  try {
    const ministry = await fetchMculture(
      todayInThailand(),
      (name) => slugByName.get(name.replace(/\s+/g, '')) ?? null,
      { signal: AbortSignal.timeout(25_000), next: { revalidate: 3_600 } } as RequestInit,
      (response) => {
        answeredAt = response.headers.get('date');
      },
    );
    ministryStatus = { triedAt, ok: true, detail: `${ministry.length} events in ${Date.now() - started} ms, answered ${answeredAt}` };
    if (ministry.length === 0) return;
    dated = combine(ministry);
    // The answer may come from the hourly cache: show when the Ministry really gave it.
    const answered = Date.parse(answeredAt ?? '');
    if (answered > Date.parse(checkedAt ?? '1970-01-01')) checkedAt = new Date(answered).toISOString();
  } catch (error) {
    const cause = error instanceof Error ? ((error.cause as { code?: string } | undefined)?.code ?? error.message) : 'failed';
    ministryStatus = { triedAt, ok: false, detail: `${cause} after ${Date.now() - started} ms` };
    asked = Date.now() - 540_000; // try again in a minute, not ten
    console.error(`[events] ministry API unavailable: ${cause}`);
  }
}

/** When any source was last read successfully (ISO time). */
export const eventsCheckedAt = () => checkedAt ?? null;

export interface EventFilters {
  provinceSlug?: string;
  /** Overlaps this range (inclusive). */
  from?: string;
  to?: string;
  /** Calendar month 1–12. */
  month?: number;
  limit?: number;
  kind?: EventRecord['kind'];
  /** Big public events first and fun runs last, for short lists. */
  highlights?: boolean;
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

const RANK: Record<EventRecord['kind'], number> = { countdown: 0, festival: 0, flower: 0, food: 0, art: 1, music: 2, other: 2, sport: 3 };

/** Dated events that have not ended, soonest first. */
export function getUpcomingEvents(filters: EventFilters = {}, today = todayInThailand()): EventRecord[] {
  return dated
    .filter((e) => e.end >= today)
    .filter((e) => !filters.provinceSlug || e.provinceSlug === filters.provinceSlug)
    .filter((e) => !filters.from || e.end >= filters.from)
    .filter((e) => !filters.to || e.start <= filters.to)
    .filter((e) => !filters.month || touchesMonth(e, filters.month))
    .filter((e) => !filters.kind || e.kind === filters.kind)
    .sort((a, b) => (filters.highlights ? RANK[a.kind] - RANK[b.kind] : 0) || sortKey(a, today).localeCompare(sortKey(b, today)) || a.end.localeCompare(b.end))
    .slice(0, filters.limit ?? 400);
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
    dated.map((e) => `${editionlessName(e.nameTh)}|${e.provinceSlug}`),
  );
  return snapshot.recurring
    .filter((e) => months.includes(e.month))
    // Late in the month, skip ones that had already finished by now last time.
    .filter((e) => e.month !== thisMonth || e.lastEnd.slice(5) >= today.slice(5) || e.lastEnd.slice(0, 4) > e.lastStart.slice(0, 4))
    .filter((e) => !provinceSlug || e.provinceSlug === provinceSlug)
    .filter((e) => !datedKeys.has(`${editionlessName(e.nameTh)}|${e.provinceSlug}`))
    .slice(0, limit);
}
