/**
 * Reads market opening days from two notations and answers "is it open?".
 *   - Thai free text from TAT: "ทุกวันศุกร์-เสาร์ 16.00-23.00 น."
 *   - OpenStreetMap opening_hours: "Fr-Su 18:00-23:00"
 * Anything it cannot read with confidence (first Sunday of the month, "closed
 * temporarily", …) gives null, and the market is then not listed.
 */

export interface MarketHours {
  /** 0 = Sunday … 6 = Saturday. */
  days: number[];
  /** Minutes after midnight; close may exceed 1440 for past-midnight closing. */
  open: number | null;
  close: number | null;
}

const THAI_DAYS = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัส', 'ศุกร์', 'เสาร์'];
const DAY = `(${THAI_DAYS.join('|')})`;
const ALL = [0, 1, 2, 3, 4, 5, 6];
const TIME_RANGE = /(\d{1,2})[.:](\d{2})\.?\s*(?:น\.?|am|pm)?\s*(?:-|–|—|ถึง|to)\s*(\d{1,2})[.:](\d{2})/;

function range(from: number, to: number): number[] {
  const out = [from];
  for (let d = from; d !== to; ) {
    d = (d + 1) % 7;
    out.push(d);
  }
  return out;
}

function times(text: string): Pick<MarketHours, 'open' | 'close'> {
  const m = text.match(TIME_RANGE);
  if (!m) return { open: null, close: null };
  const [h1, m1, h2, m2] = m.slice(1).map(Number);
  if (h1 > 24 || h2 > 24 || m1 > 59 || m2 > 59) return { open: null, close: null };
  const open = h1 * 60 + m1;
  const close = h2 * 60 + m2;
  return { open, close: close <= open ? close + 1440 : close };
}

const sorted = (days: Iterable<number>) => [...new Set(days)].sort((a, b) => a - b);

export function parseThaiHours(raw: string | null): MarketHours | null {
  if (!raw) return null;
  const text = raw.replace(/พฤหัสบดี/g, 'พฤหัส').replace(/[ \t]+/g, ' ');
  if (/ชั่วคราว|ถาวร|ยกเลิก|เลิกกิจการ/.test(text)) return null;
  if (/แรกของ|สุดท้ายของ|สัปดาห์ที่|เดือนละ|ต้นเดือน|สิ้นเดือน|วันที่\s*\d|เว้นสัปดาห์|วันพระ/.test(text)) return null;

  // A table with one line per weekday, closed days marked ปิด.
  const table = text.split(/\n/).map((line) => line.trim().match(new RegExp(`^(?:วัน)?${DAY}\\s*:?\\s*(ปิด|\\d)`)));
  if (table.filter(Boolean).length >= 3) {
    const days = table.flatMap((m) => (m && m[2] !== 'ปิด' ? [THAI_DAYS.indexOf(m[1])] : []));
    return days.length > 0 ? { days: sorted(days), ...times(text) } : null;
  }

  const closedPart = text.match(new RegExp(`(?:ยกเว้น|เว้น|หยุด(?!นัก|ราช|เสาร์)|(?<!เ)ปิด)\\s*(?:ทุก)?\\s*(?:วัน)?\\s*(${DAY}(?:\\s*(?:,|-|และ|กับ)?\\s*(?:วัน)?${DAY})*)`));
  const closed = closedPart ? THAI_DAYS.flatMap((d, i) => (closedPart[1].includes(d) ? [i] : [])) : [];
  const rest = closedPart ? text.replace(closedPart[0], ' ') : text;

  const days = new Set<number>();
  if (new RegExp(`ทุกวัน(?!\\s*${DAY})`).test(rest)) for (const d of ALL) days.add(d);
  for (const m of rest.matchAll(new RegExp(`${DAY}\\s*(?:-|–|—|ถึง)\\s*(?:วัน)?${DAY}`, 'g'))) {
    for (const d of range(THAI_DAYS.indexOf(m[1]), THAI_DAYS.indexOf(m[2]))) days.add(d);
  }
  if (days.size === 0 || days.size < 7) THAI_DAYS.forEach((d, i) => rest.includes(d) && days.add(i));
  for (const d of closed) days.delete(d);
  return days.size > 0 ? { days: sorted(days), ...times(rest) } : null;
}

const OSM_DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export function parseOsmHours(raw: string | undefined): MarketHours | null {
  if (!raw || /24\/7|\[|week|day \d|sun(?:rise|set)|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec/.test(raw)) return null;
  const days = new Set<number>();
  let time: Pick<MarketHours, 'open' | 'close'> = { open: null, close: null };
  for (const rule of raw.split(';')) {
    const text = rule.trim();
    if (!text || /\boff\b|closed/i.test(text)) continue;
    const found = new Set<number>();
    for (const m of text.matchAll(/\b(Su|Mo|Tu|We|Th|Fr|Sa)\b(?:\s*-\s*\b(Su|Mo|Tu|We|Th|Fr|Sa)\b)?/g)) {
      for (const d of range(OSM_DAYS.indexOf(m[1]), OSM_DAYS.indexOf(m[2] ?? m[1]))) found.add(d);
    }
    const span = times(text);
    if (found.size === 0) {
      if (span.open === null || /[A-Za-z]{3,}/.test(text)) continue; // not understood
      for (const d of ALL) found.add(d);
    }
    if (time.open === null) time = span;
    for (const d of found) days.add(d);
  }
  return days.size > 0 ? { days: sorted(days), ...time } : null;
}

// ---------------------------------------------------------------------------

export function thaiClock(now: Date = new Date()): { day: number; minutes: number } {
  const local = new Date(now.getTime() + 7 * 3_600_000);
  return { day: local.getUTCDay(), minutes: local.getUTCHours() * 60 + local.getUTCMinutes() };
}

export function isOpenAt(hours: MarketHours, clock: { day: number; minutes: number }): boolean {
  const { days, open, close } = hours;
  if (open === null || close === null) return false;
  if (days.includes(clock.day) && clock.minutes >= open && clock.minutes < close) return true;
  // Still going from the evening before.
  return days.includes((clock.day + 6) % 7) && clock.minutes + 1440 < close;
}

export function clockText(minutes: number): string {
  const m = minutes % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}.${String(m % 60).padStart(2, '0')}`;
}

const SHORT = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
/** "ทุกวัน", "ศ.–อา.", "จ. พฤ." */
export function daysText(days: number[]): string {
  if (days.length === 7) return 'ทุกวัน';
  if (days.length >= 3) {
    for (const start of days) {
      const run = Array.from({ length: days.length }, (_, i) => (start + i) % 7);
      if (run.every((d) => days.includes(d))) return `${SHORT[start]}–${SHORT[run[run.length - 1]]}`;
    }
  }
  const order = days.includes(6) && days.includes(0) && days.length === 2 ? [6, 0] : days;
  return order.map((d) => SHORT[d]).join(' ');
}
