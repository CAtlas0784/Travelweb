/**
 * Rule-based trip planner: works with no AI, no key and no network. Given a
 * province, dates, people, budget and styles it
 *   1. scores real places (style match, completeness, photo),
 *   2. groups them into days so each day stays in one area,
 *   3. orders each day by nearest next stop,
 *   4. picks a stay near the middle of the trip that fits the budget,
 *   5. attaches events whose dates overlap the trip.
 * The AI helper only re-chooses among the candidates produced here.
 */

import { addDays, daysBetween } from '@/lib/dates';
import { haversineKm } from '@/lib/geo/distance';
import { THEMES } from '@/lib/recommend';
import { getUpcomingEvents } from '@/lib/data-sources/events-store';
import { getStay, getStaysNear, listStays, type NearbyStay } from '@/lib/data-sources/stays-store';
import { completeness, getAllPlaces, getPlaceBySlug } from '@/lib/data-sources/store';
import type { Market } from '@/lib/markets/build';
import { marketsNear } from '@/lib/markets/store';
import type { EventRecord, PlaceRecord, StayRecord } from '@/lib/data-sources/types';
import { nightlyRate, roomsFor, tripBudget, type TripBudget } from './budget';
import { PER_DAY, type TripRequest } from './request';

const DAY_RADIUS_KM = 35;
/** Share of the budget the stay may take before food, transport and fees. */
const STAY_SHARE = 0.45;

export interface Candidate {
  place: PlaceRecord;
  score: number;
  /** Styles from the request this place matches. */
  matched: string[];
}

export interface PlanStop {
  place: PlaceRecord;
  matched: string[];
  /** Straight-line km from the previous stop that day. */
  kmFromPrevious: number | null;
}

export interface PlanDay {
  date: string;
  stops: PlanStop[];
  events: EventRecord[];
  /** Walking streets and markets held that weekday near the day's stops. */
  markets: Array<Market & { km: number }>;
}

export interface TripPlan {
  /** The request with days and stay filled in — feed to tripHref() to share. */
  trip: TripRequest;
  days: PlanDay[];
  stay: (StayRecord & { distanceKm?: number }) | null;
  otherStays: NearbyStay[];
  budget: TripBudget;
  /** Unused places, best first, for "swap this stop". */
  spares: PlaceRecord[];
  candidateCount: number;
}

const km = (a: PlaceRecord, b: PlaceRecord) =>
  haversineKm(a.latitude as number, a.longitude as number, b.latitude as number, b.longitude as number);

export function tripCandidates(trip: Pick<TripRequest, 'province' | 'styles'>, limit = 60): Candidate[] {
  const themes = THEMES.filter((t) => trip.styles.includes(t.id));
  const out: Candidate[] = [];
  for (const place of getAllPlaces()) {
    if (place.provinceSlug !== trip.province || place.latitude === null || place.longitude === null) continue;
    const matched = themes
      .filter((t) => t.categories.some((c) => place.categorySlugs.includes(c)) || t.words.some((w) => w.length > 3 && place.nameTh.includes(w)))
      .map((t) => t.id);
    out.push({ place, matched, score: matched.length * 9 + completeness(place) });
  }
  return out.sort((a, b) => b.score - a.score || a.place.slug.localeCompare(b.place.slug)).slice(0, limit);
}

/** Visits stops in nearest-next order, starting from the one furthest from the rest. */
export function orderByDistance(places: PlaceRecord[]): PlaceRecord[] {
  if (places.length < 3) return places;
  const rest = [...places];
  const spread = (p: PlaceRecord) => places.reduce((sum, q) => sum + km(p, q), 0);
  rest.sort((a, b) => spread(b) - spread(a) || a.slug.localeCompare(b.slug));
  const route = [rest.shift()!];
  while (rest.length > 0) {
    const last = route[route.length - 1];
    let best = 0;
    for (let i = 1; i < rest.length; i++) if (km(last, rest[i]) < km(last, rest[best])) best = i;
    route.push(rest.splice(best, 1)[0]);
  }
  return route;
}

function chooseDays(candidates: Candidate[], dayCount: number, perDay: number): PlaceRecord[][] {
  const pool = [...candidates];
  const days: PlaceRecord[][] = [];
  for (let d = 0; d < dayCount && pool.length > 0; d++) {
    const seed = pool.shift()!;
    const day = [seed];
    while (day.length < perDay) {
      let bestIndex = -1;
      let bestValue = -Infinity;
      pool.forEach((candidate, index) => {
        const distance = km(seed.place, candidate.place);
        if (distance > DAY_RADIUS_KM) return;
        const sameKind = day.filter((x) => x.place.categorySlugs[1] === candidate.place.categorySlugs[1]).length;
        const value = candidate.score - distance * 0.35 - sameKind * 4;
        if (value > bestValue) {
          bestValue = value;
          bestIndex = index;
        }
      });
      if (bestIndex < 0) break; // nothing else nearby: a shorter day beats a long drive
      day.push(pool.splice(bestIndex, 1)[0]);
    }
    days.push(orderByDistance(day.map((c) => c.place)));
  }
  while (days.length < dayCount) days.push([]);
  return days;
}

function centre(places: PlaceRecord[]): { lat: number; lng: number } | null {
  if (places.length === 0) return null;
  return {
    lat: places.reduce((s, p) => s + (p.latitude as number), 0) / places.length,
    lng: places.reduce((s, p) => s + (p.longitude as number), 0) / places.length,
  };
}

/** Affordable stays near the trip, best first; the cheapest nearby when none fit. */
export function stayOptions(trip: TripRequest, places: PlaceRecord[], limit = 8): NearbyStay[] {
  const nights = daysBetween(trip.start, trip.end);
  const middle = centre(places);
  if (nights === 0 || !middle) return [];
  let near = getStaysNear({ ...middle, radiusKm: 30, limit: 400 });
  if (near.length < 12) near = getStaysNear({ ...middle, radiusKm: 70, limit: 400 });
  const rate = (s: StayRecord) => nightlyRate(s, trip.start);
  const cap = trip.budget ? (trip.budget * STAY_SHARE) / (nights * roomsFor(trip.people)) : 2000;
  const affordable = near.filter((s) => rate(s) <= cap);
  if (affordable.length === 0) return near.sort((a, b) => rate(a) - rate(b)).slice(0, limit);
  // Close by first; within the cap a somewhat better-priced room is worth a few km.
  const value = (s: NearbyStay) => -s.distanceKm * 0.12 + Math.min(rate(s) / cap, 0.8) * 2 + (s.website || s.phone ? 0.5 : 0);
  return affordable.sort((a, b) => value(b) - value(a) || a.id.localeCompare(b.id)).slice(0, limit);
}

export function buildPlan(trip: TripRequest): TripPlan {
  const dayCount = daysBetween(trip.start, trip.end) + 1;
  const candidates = tripCandidates(trip);
  const matchedBySlug = new Map(candidates.map((c) => [c.place.slug, c.matched]));

  const chosen: PlaceRecord[][] = trip.days
    ? trip.days.map((slugs) =>
        [...new Set(slugs)]
          .map((slug) => getPlaceBySlug(slug))
          .filter((p): p is NonNullable<typeof p> => p !== null && p.latitude !== null && p.longitude !== null),
      )
    : chooseDays(candidates, dayCount, PER_DAY[trip.pace]);

  const all = chosen.flat();
  const events = getUpcomingEvents({ provinceSlug: trip.province, from: trip.start, to: trip.end, highlights: true });
  const days: PlanDay[] = chosen.map((places, i) => {
    const date = addDays(trip.start, i);
    return {
      date,
      events: events.filter((e) => e.start <= date && e.end >= date),
      markets: marketsNear(
        places.map((p) => ({ lat: p.latitude as number, lng: p.longitude as number })),
        new Date(Date.parse(date)).getUTCDay(),
      ).filter((m) => !places.some((p) => p.slug === m.id)),
      stops: places.map((place, n) => ({
        place,
        matched: matchedBySlug.get(place.slug) ?? [],
        kmFromPrevious: n === 0 ? null : Math.round(km(places[n - 1], place) * 10) / 10,
      })),
    };
  });

  const options = stayOptions(trip, all);
  let stay: TripPlan['stay'] = null;
  if (trip.stay === null) stay = options[0] ?? (dayCount > 1 ? (listStays({ provinceSlug: trip.province, pageSize: 1 }).stays[0] ?? null) : null);
  else if (trip.stay !== '') stay = options.find((s) => s.id === trip.stay) ?? getStay(trip.stay);

  const used = new Set(all.map((p) => p.slug));
  return {
    trip: { ...trip, days: chosen.map((d) => d.map((p) => p.slug)), stay: stay?.id ?? '' },
    days,
    stay,
    otherStays: options.filter((s) => s.id !== stay?.id).slice(0, 4),
    budget: tripBudget(trip, stay, all),
    spares: candidates.filter((c) => !used.has(c.place.slug)).map((c) => c.place),
    candidateCount: candidates.length,
  };
}

/** Best unused place for this stop's slot: near the rest of the day. */
export function swapFor(plan: TripPlan, dayIndex: number, stopIndex: number): PlaceRecord | null {
  const stops = plan.days[dayIndex].stops.map((s) => s.place);
  const anchor = stops.find((_, i) => i !== stopIndex) ?? stops[stopIndex];
  const near = plan.spares.filter((p) => km(anchor, p) <= DAY_RADIUS_KM);
  return near[0] ?? null;
}
