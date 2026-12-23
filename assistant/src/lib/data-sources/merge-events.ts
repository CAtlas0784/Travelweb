/**
 * Combines event lists that describe some of the same events. Earlier lists win
 * on dates and links (official first); a later duplicate only fills in blanks.
 */

import { daysBetween } from '@/lib/dates';
import { editionlessName } from './providers/tat-events';
import type { EventRecord } from './types';

function pairs(text: string): Set<string> {
  const out = new Set<string>();
  for (let i = 0; i < text.length - 1; i++) out.add(text.slice(i, i + 2));
  return out;
}

/** 0–1: how much two names share, ignoring words every listing uses. */
export function nameSimilarity(a: string, b: string, provinceTh = ''): number {
  const clean = (name: string) =>
    editionlessName(name.replaceAll(provinceTh || '\0', '')).replace(/จังหวัด|ขอเชิญ|กิจกรรม|เทศกาล|ประเพณี|งาน|countdown|เคา(?:น)?[ทต]์?ดาวน์|เคาน์?ต์?ดาวน์|celebration|christmas|bangkok|thailand|20\d\d/gi, '');
  const x = clean(a);
  const y = clean(b);
  if (x.length < 3 || y.length < 3) return x === y ? 1 : 0;
  if (x === y) return 1;
  // "one" (from ONE BANGKOK) sits inside many names: too short to prove anything.
  if (Math.min(x.length, y.length) < 5) return 0;
  if (x.includes(y) || y.includes(x)) return 1;
  const p = pairs(x);
  const q = pairs(y);
  let shared = 0;
  for (const pair of p) if (q.has(pair)) shared += 1;
  // Against the shorter name, so a subtitle on one side does not hide a match.
  return shared / Math.min(p.size, q.size);
}

const COUNTDOWN = /countdown|ดาวน์/i;

export function sameEvent(a: EventRecord, b: EventRecord, provinceTh = ''): boolean {
  if (a.url === b.url && a.url.length > 40) return true;
  if (a.provinceSlug !== b.provinceSlug) return false;
  // One-day ceremonies share a name across temples: same date AND venue needed.
  if (/สวดมนต์ข้ามปี|ตักบาตร/.test(a.nameTh) && /สวดมนต์ข้ามปี|ตักบาตร/.test(b.nameTh) && a.venue !== b.venue) return false;
  // Exactly the same run of days in one province outside Bangkok is strong evidence by
  // itself, so names written differently by two sources need to share less.
  const sameRun = a.start === b.start && a.end === b.end && a.start < a.end && a.sourceName !== b.sourceName;
  if (sameRun && a.provinceSlug !== 'bangkok') {
    if (COUNTDOWN.test(a.nameTh) && COUNTDOWN.test(b.nameTh)) return true;
    if (nameSimilarity(a.nameTh, b.nameTh, provinceTh) >= 0.35) return true;
  }
  // In Bangkok many things share a weekend, but not a run of a week or more.
  if (sameRun && daysBetween(a.start, a.end) >= 7 && nameSimilarity(a.nameTh, b.nameTh, provinceTh) >= 0.45) return true;
  // A mall's countdown is not the mall's Christmas show.
  if (COUNTDOWN.test(a.nameTh) !== COUNTDOWN.test(b.nameTh)) return false;
  if (a.start > b.end || b.start > a.end) return false;
  if (Math.abs(daysBetween(a.start, b.start)) > 3 && Math.abs(daysBetween(a.end, b.end)) > 3) return false;
  // One source rarely lists an event twice, but often lists look-alikes (two Christmas parties).
  return nameSimilarity(a.nameTh, b.nameTh, provinceTh) >= (a.sourceName === b.sourceName ? 1 : 0.6);
}

export function mergeEvents(lists: EventRecord[][], provinceNames: ReadonlyMap<string, string> = new Map()): EventRecord[] {
  const merged: EventRecord[] = [];
  for (const event of lists.flat()) {
    const twin = merged.findIndex((m) => sameEvent(m, event, provinceNames.get(m.provinceSlug)));
    if (twin < 0) {
      merged.push(event);
      continue;
    }
    const kept = merged[twin];
    merged[twin] = {
      ...kept,
      venue: kept.venue ?? event.venue,
      free: kept.free ?? (kept.priceFrom ? null : event.free),
      ...(kept.priceFrom || kept.free || !event.priceFrom ? {} : { priceFrom: event.priceFrom }),
      descriptionTh: kept.descriptionTh ?? event.descriptionTh,
      kind: kept.kind === 'other' ? event.kind : kept.kind,
    };
  }
  return merged;
}
