/** Date helpers for YYYY-MM-DD strings in Thailand time (UTC+7, no DST). */

export const THAI_MONTHS = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
];
const SHORT = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

export function todayInThailand(now: Date = new Date()): string {
  return new Date(now.getTime() + 7 * 3_600_000).toISOString().slice(0, 10);
}

export function isIsoDate(value: string | null | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value;
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(date) + days * 86_400_000).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
}

/** "27–31 ธ.ค. 2569", "26 ธ.ค. 2569 – 6 ม.ค. 2570", "10 ม.ค. 2570" (Buddhist era). */
export function formatThaiRange(start: string, end: string = start): string {
  const [ys, ms, ds] = start.split('-').map(Number);
  const [ye, me, de] = end.split('-').map(Number);
  const tail = `${de} ${SHORT[me - 1]} ${ye + 543}`;
  if (start === end) return tail;
  if (ys === ye && ms === me) return `${ds}–${tail}`;
  return ys === ye ? `${ds} ${SHORT[ms - 1]} – ${tail}` : `${ds} ${SHORT[ms - 1]} ${ys + 543} – ${tail}`;
}
