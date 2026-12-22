/**
 * A trip lives entirely in its URL: /plan?province=…&start=…&end=…&d=…&stay=…
 * That makes every plan shareable (LINE, chat) and bookmarkable without
 * accounts or a database. This module is the only place that reads/writes it.
 */

import { addDays, daysBetween, isIsoDate, todayInThailand } from '@/lib/dates';
import { THEMES } from '@/lib/recommend';

export type Pace = 'easy' | 'normal' | 'full';
export const PER_DAY: Record<Pace, number> = { easy: 2, normal: 3, full: 4 };
export const MAX_DAYS = 7;

export interface TripRequest {
  province: string;
  start: string;
  end: string;
  people: number;
  /** Whole-trip budget in baht for everyone; null = not set. */
  budget: number | null;
  styles: string[];
  pace: Pace;
  /** Editable cost assumptions, baht. */
  food: number; // per person per day
  move: number; // per car per day, local transport
  travel: number; // per person, getting there and back
  /** Place slugs per day; null = let the planner choose. */
  days: string[][] | null;
  /** Stay id; '' = no stay wanted; null = let the planner choose. */
  stay: string | null;
}

export const DEFAULTS = { people: 2, food: 350, move: 600, travel: 0 };

type Params = Record<string, string | string[] | undefined>;

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)?.trim() ?? '';

function int(value: string, fallback: number, min: number, max: number): number {
  if (value === '' || !/^\d+$/.test(value)) return fallback;
  return Math.min(Math.max(Number(value), min), max);
}

/** Next Saturday–Sunday, the usual trip when no date was given. */
export function defaultDates(today = todayInThailand()): { start: string; end: string } {
  const weekday = new Date(Date.parse(today)).getUTCDay();
  const start = addDays(today, (6 - weekday + 7) % 7 || 7);
  return { start, end: addDays(start, 1) };
}

/** Reads a trip from the query; null when no valid province was chosen yet. */
export function parseTrip(params: Params, provinceSlugs: ReadonlySet<string>, today = todayInThailand()): TripRequest | null {
  const province = one(params.province);
  if (!provinceSlugs.has(province)) return null;

  const fallback = defaultDates(today);
  let start = isIsoDate(one(params.start)) ? one(params.start) : fallback.start;
  let end = isIsoDate(one(params.end)) ? one(params.end) : addDays(start, 1);
  if (end < start) [start, end] = [end, start];
  if (daysBetween(start, end) >= MAX_DAYS) end = addDays(start, MAX_DAYS - 1);

  const styleParam = params.style;
  const styles = (Array.isArray(styleParam) ? styleParam : (styleParam ?? '').split(','))
    .filter((s) => THEMES.some((t) => t.id === s))
    .slice(0, 5);
  const pace = one(params.pace);
  const dayParam = one(params.d);
  const total = daysBetween(start, end) + 1;
  const days = dayParam
    ? Array.from({ length: total }, (_, i) =>
        (dayParam.split('_')[i] ?? '')
          .split('.')
          .filter((s) => /^[a-z0-9-]{1,100}$/.test(s))
          .slice(0, 6),
      )
    : null;
  const stay = params.stay === undefined ? null : one(params.stay);

  return {
    province,
    start,
    end,
    people: int(one(params.people), DEFAULTS.people, 1, 20),
    budget: int(one(params.budget), 0, 0, 1_000_000) || null,
    styles: [...new Set(styles)],
    pace: pace === 'easy' || pace === 'full' ? pace : 'normal',
    food: int(one(params.food), DEFAULTS.food, 0, 5000),
    move: int(one(params.move), DEFAULTS.move, 0, 10_000),
    travel: int(one(params.travel), DEFAULTS.travel, 0, 50_000),
    days,
    stay: stay !== null && /^\d{0,25}$/.test(stay) ? stay : null,
  };
}

export function tripHref(trip: TripRequest): string {
  const q = new URLSearchParams({ province: trip.province, start: trip.start, end: trip.end, people: String(trip.people) });
  if (trip.budget) q.set('budget', String(trip.budget));
  if (trip.styles.length > 0) q.set('style', trip.styles.join(','));
  if (trip.pace !== 'normal') q.set('pace', trip.pace);
  if (trip.food !== DEFAULTS.food) q.set('food', String(trip.food));
  if (trip.move !== DEFAULTS.move) q.set('move', String(trip.move));
  if (trip.travel !== DEFAULTS.travel) q.set('travel', String(trip.travel));
  if (trip.days) q.set('d', trip.days.map((day) => day.join('.')).join('_'));
  if (trip.stay !== null) q.set('stay', trip.stay);
  return `/plan?${q}`;
}
