/**
 * Trip cost arithmetic. Always computed here, never by the AI. Stays and entry
 * fees come from the data; food and transport are assumptions the user can
 * edit. Unknown entry fees are counted and reported, not treated as free.
 */

import { daysBetween } from '@/lib/dates';
import type { PlaceRecord, StayRecord } from '@/lib/data-sources/types';
import { entryFee } from './fees';
import type { TripRequest } from './request';

export interface BudgetLine {
  key: 'stay' | 'food' | 'move' | 'entry' | 'travel';
  label: string;
  amount: number;
  detail: string;
}

export interface TripBudget {
  lines: BudgetLine[];
  total: number;
  /** Places whose entry fee the source does not state. */
  unknownFees: number;
  /** budget − total; null when no budget was set. */
  left: number | null;
}

/** November–April is Thailand's travel season: use the property's high rate. */
export function nightlyRate(stay: Pick<StayRecord, 'low' | 'high'>, date: string): number {
  const month = Number(date.slice(5, 7));
  return month >= 11 || month <= 4 ? stay.high : stay.low;
}

export const roomsFor = (people: number) => Math.ceil(people / 2);
export const carsFor = (people: number) => Math.ceil(people / 4);

const baht = (n: number) => n.toLocaleString('th-TH');

export function tripBudget(
  trip: Pick<TripRequest, 'start' | 'end' | 'people' | 'budget' | 'food' | 'move' | 'travel'>,
  stay: Pick<StayRecord, 'low' | 'high'> | null,
  places: Array<Pick<PlaceRecord, 'admissionRaw'>>,
): TripBudget {
  const nights = daysBetween(trip.start, trip.end);
  const days = nights + 1;
  const rooms = roomsFor(trip.people);
  const cars = carsFor(trip.people);
  const lines: BudgetLine[] = [];

  if (stay && nights > 0) {
    const rate = nightlyRate(stay, trip.start);
    lines.push({ key: 'stay', label: 'ที่พัก', amount: rate * rooms * nights, detail: `${baht(rate)} × ${rooms} ห้อง × ${nights} คืน` });
  }
  lines.push({ key: 'food', label: 'อาหาร', amount: trip.food * trip.people * days, detail: `${baht(trip.food)} × ${trip.people} คน × ${days} วัน (ประมาณ)` });
  lines.push({ key: 'move', label: 'เดินทางในพื้นที่', amount: trip.move * cars * days, detail: `${baht(trip.move)} × ${cars} คัน × ${days} วัน (ประมาณ)` });

  let entry = 0;
  let unknownFees = 0;
  for (const place of places) {
    const fee = entryFee(place.admissionRaw);
    if (fee === null) unknownFees += 1;
    else entry += fee * trip.people;
  }
  lines.push({
    key: 'entry',
    label: 'ค่าเข้าสถานที่',
    amount: entry,
    detail: unknownFees > 0 ? `ไม่ทราบค่าเข้าอีก ${unknownFees} แห่ง` : 'ราคาผู้ใหญ่คนไทย',
  });
  if (trip.travel > 0) {
    lines.push({ key: 'travel', label: 'เดินทางไป-กลับ', amount: trip.travel * trip.people, detail: `${baht(trip.travel)} × ${trip.people} คน` });
  }
  const total = lines.reduce((sum, line) => sum + line.amount, 0);
  return { lines, total, unknownFees, left: trip.budget === null ? null : trip.budget - total };
}
