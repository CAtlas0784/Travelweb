/**
 * Local events from the 76 provincial public-relations offices (*.prd.go.th).
 *
 * These offices post on their website what they also post on Facebook, so this
 * reaches local events that no event calendar lists. A headline becomes an event
 * only when it names a festival-like event AND gives its dates; everything else
 * (meetings, notices, ceremonies already held) is ignored. No AI: rules only.
 */

import { stripHtml } from '../normalizers/text';
import type { EventRecord } from '../types';
import { kindFor } from './tat-events';

const UA = { 'User-Agent': 'SiamAtlas-events/1.0 (student project; reads public event listings)' };
/** Front page and the announcements list; the same ids on every office's site. */
const PAGES = ['/th/page/item/index/id/12', '/th/content/category/index/id/9'];

export const officeHost = (slug: string) =>
  `https://${slug === 'phra-nakhon-si-ayutthaya' ? 'ayutthaya' : slug.replaceAll('-', '')}.prd.go.th`;

const MONTHS: Array<[RegExp, number]> = [
  ['มกราคม|ม\\.ค\\.', 1], ['กุมภาพันธ์|ก\\.พ\\.', 2], ['มีนาคม|มี\\.ค\\.', 3], ['เมษายน|เม\\.ย\\.', 4],
  ['พฤษภาคม|พ\\.ค\\.', 5], ['มิถุนายน|มิ\\.ย\\.', 6], ['กรกฎาคม|ก\\.ค\\.', 7], ['สิงหาคม|ส\\.ค\\.', 8],
  ['กันยายน|ก\\.ย\\.', 9], ['ตุลาคม|ต\\.ค\\.', 10], ['พฤศจิกายน|พ\\.ย\\.', 11], ['ธันวาคม|ธ\\.ค\\.', 12],
].map(([pattern, n]) => [new RegExp(`^(?:${pattern})$`), n as number]);
const MONTH = '(มกราคม|กุมภาพันธ์|มีนาคม|เมษายน|พฤษภาคม|มิถุนายน|กรกฎาคม|สิงหาคม|กันยายน|ตุลาคม|พฤศจิกายน|ธันวาคม|(?:มี|เม|มิ|[มกพสตธ])\\.[คพย]\\.)';
const YEAR = '(?:\\s*(?:พ\\.ศ\\.\\s*)?(\\d{4}|\\d{2})(?!\\d|[.:]))?';
const DATES = new RegExp(`(\\d{1,2})(?:\\s*${MONTH}${YEAR})?\\s*(?:-|–|—|ถึง(?:วันที่)?)\\s*(\\d{1,2})\\s*${MONTH}${YEAR}|(\\d{1,2})\\s*${MONTH}${YEAR}`);

const monthNumber = (text: string) => MONTHS.find(([re]) => re.test(text))?.[1] ?? 0;

/** "26-27 ธันวาคม 2569", "30 ธ.ค. 69 – 1 ม.ค. 70", "23-25 ธ.ค. นี้" → ISO dates. */
export function parseThaiDates(raw: string, today: string): { start: string; end: string; yearGiven: boolean } | null {
  const text = raw.replace(/[๐-๙]/g, (d) => String(d.charCodeAt(0) - 0x0e50));
  const m = text.match(DATES);
  if (!m) return null;
  const [d1, mo1, y1, d2, mo2, y2] = m[7] ? [m[7], m[8], m[9], m[7], m[8], m[9]] : [m[1], m[2] ?? m[5], m[3], m[4], m[5], m[6]];
  const endMonth = monthNumber(mo2);
  const startMonth = monthNumber(mo1);
  const year = (y: string | undefined) => (y ? (y.length === 2 ? 2500 + Number(y) : Number(y)) - 543 : null);
  // No year given: the next time that month comes round, or last month's if just past.
  const [thisYear, thisMonth] = today.split('-').map(Number);
  const guessed = endMonth < thisMonth - 6 ? thisYear + 1 : thisYear;
  const endYear = year(y2) ?? guessed;
  const startYear = year(y1) ?? (startMonth > endMonth ? endYear - 1 : endYear);
  const iso = (y: number, mo: number, d: string) => `${y}-${String(mo).padStart(2, '0')}-${d.padStart(2, '0')}`;
  const start = iso(startYear, startMonth, d1);
  const end = iso(endYear, endMonth, d2);
  const real = (day: string) => !Number.isNaN(Date.parse(day)) && new Date(Date.parse(day)).toISOString().startsWith(day);
  return real(start) && real(end) && start <= end ? { start, end, yearGiven: Boolean(y2) } : null;
}

const NOT_AN_OUTING =
  /ประชุม|ประกาศ|รับสมัคร|สมัครเข้าร่วม|อุบัติเหตุ|ความปลอดภัย|กวาดล้าง|พระบรมศพ|จันทน์|พระราชพิธี|ถวายพระพร|บำเพ็ญกุศล|job ?fair|งบประมาณ|ขายทอดตลาด|ประมูล|สำรวจ|ตรวจเยี่ยม|อบรม|สัมมนา|otop city|ลงพื้นที่|บริจาค|นายก(?:ฯ|รัฐมนตรี)|รวมน้ำใจ|เลื่อน|ยกเลิก/i;
const STRONG =
  /(?:งาน\s*)?(?:มหกรรม|เทศกาล|ประเพณี(?!ทาง|อัน|และ|วัฒนธรรม)|ถนนคนเดิน|ตลาดย้อนยุค)|งาน\s*[“"]?\s*(?:กาชาด|ประจำปี|ปีใหม่|บุญ|วัด|ฤดูหนาว|ของดี|แสดงแสง|ย้อนยุค|วัน)|[A-Za-z][A-Za-z0-9 '&-]*(?:festival|fest|fair|market|run|marathon|countdown|carnival)\b/i;
/** Where the name stops and the news writer's sentence goes on. */
const NAME_ENDS =
  /\s*(?:ระหว่าง|ในวันที่|วันที่|ณ\s|\s(?:เตรียม|ชู|ชวน|เชิญ|เนรมิต|เสิร์ฟ|จัดเต็ม|จัดใหญ่|จัดขึ้น|ขับเคลื่อน|กระตุ้น|ส่งท้าย|สืบสาน|เปิดพื้นที่|พร้อม|ภายใต้|โดย|เริ่ม|ที่|เพื่อ|เข้าชม)|[”"!]|\p{Extended_Pictographic}|\d{1,2}\s*(?:[-–—]\s*\d{1,2}\s*)?(?:ธ\.|ม\.|ก\.|มี\.|เม\.|พ\.|มิ\.|ส\.|ต\.|มกรา|กุมภา|มีนา|เมษา|พฤษภา|มิถุนา|กรกฎา|สิงหา|กันยา|ตุลา|พฤศจิกา|ธันวา))/u;
/** Season names are not events. */
const TOO_VAGUE = /^(?:งาน)?(?:เทศกาล|ประเพณี|มหกรรม|ปีใหม่|ประจำปี|คริสต์มาส|สงกรานต์|และ|วัด|ขึ้น|ต้อนรับ|ส่งท้าย|ปีเก่า|\s|\d)*$/;

export function eventName(title: string): string | null {
  const start = title.search(STRONG);
  if (start < 0) return null;
  const rest = title.slice(start).replace(/^งาน\s+/, '');
  const stop = rest.search(NAME_ENDS);
  const name = (stop > 0 ? rest.slice(0, stop) : rest).replace(/[“”"\s,(-]+$/, '').replace(/[“"]/g, '').replace(/\s+/g, ' ').trim();
  return name.length >= 8 && name.length <= 110 && !TOO_VAGUE.test(name) ? name : null;
}

/**
 * `recent`: whether the post itself is new. "10-12 มี.ค. นี้" in an old post means a
 * March that is long gone, so dates without a year count only in recent posts.
 */
export function parseHeadline(title: string, today: string, recent: boolean): Pick<EventRecord, 'nameTh' | 'start' | 'end' | 'venue' | 'free'> | null {
  if (NOT_AN_OUTING.test(title)) return null;
  const dates = parseThaiDates(title, today);
  const nameTh = eventName(title);
  if (dates && !dates.yearGiven && !(recent && Date.parse(dates.start) - Date.parse(today) < 60 * 86_400_000)) return null;
  if (!dates || !nameTh || dates.end < today || Date.parse(dates.end) - Date.parse(dates.start) > 125 * 86_400_000) return null;
  const venue = title.match(/(?:^|\s)ณ\s*([^\p{Extended_Pictographic}!]{4,90})/u)?.[1]?.replace(/\s(?:เพื่อ|โดย|ตลอดจน|ซึ่ง|และมี).*$/, '').trim() ?? null;
  return { nameTh, start: dates.start, end: dates.end, venue, free: /เข้าชมฟรี|ชมฟรี|ฟรีตลอดงาน/.test(title) ? true : null };
}

type Found = NonNullable<ReturnType<typeof parseHeadline>>;
const record = (id: string, event: Found, provinceSlug: string, url: string, today: string): EventRecord => ({
  id: `prd-${id}`,
  ...event,
  provinceSlug,
  kind: kindFor(event.nameTh, 'เทศกาล'),
  url,
  sourceName: 'ประชาสัมพันธ์จังหวัด',
  descriptionTh: null,
  checkedAt: today,
});

/** Articles opened per run; keeps the job short on a busy news day. */
const MAX_ARTICLES = 80;
/** Post numbers are shared by all offices and only go up: roughly 9,000 a month in 2026. */
const RECENT_POSTS = 12_000;
const POST = /<a[^>]+href="[^"]*(\/th\/content\/category\/detail\/id\/\d+\/iid\/(\d+))"[^>]*>([\s\S]*?)<\/a>/g;
export const newestPost = (html: string) => Math.max(0, ...[...html.matchAll(POST)].map((m) => Number(m[2])));

/**
 * Some posts name the event in the headline and give its dates only in the text:
 * "…จัดขึ้นระหว่างวันที่ 30 ธันวาคม 2569 ถึง 8 มกราคม 2570 ณ …". Only that wording,
 * with a year, is trusted; other dates in the text are often of press meetings.
 */
export function parseArticle(title: string, html: string, today: string): ReturnType<typeof parseHeadline> {
  if (NOT_AN_OUTING.test(title) || !eventName(title)) return null;
  const text = (stripHtml(html.replace(/&[nm]dash;/g, '–').replace(/&nbsp;/g, ' ')) ?? '').replace(/\s+/g, ' ');
  const at = text.search(/ระหว่างวันที่\s*[\d๐-๙]/);
  if (at < 0) return null;
  const phrase = text.slice(at, at + 160).replace(/^ระหว่างวันที่\s*/, '');
  const dates = parseThaiDates(phrase.slice(0, 60), today);
  return dates?.yearGiven ? parseHeadline(`${title.replace(/ระหว่างวันที่.*$/, '')} ระหว่างวันที่ ${phrase}`, today, true) : null;
}

/** Recent posts that name an event but give no date in the headline: worth opening. */
export function undatedPosts(html: string, today: string, newest: number): Array<{ path: string; id: string; title: string }> {
  const out = new Map<string, { path: string; id: string; title: string }>();
  for (const m of html.matchAll(POST)) {
    const title = (stripHtml(m[3]) ?? '').replace(/\s+/g, ' ').trim();
    if (Number(m[2]) <= newest - RECENT_POSTS || NOT_AN_OUTING.test(title) || !eventName(title) || parseThaiDates(title, today)) continue;
    out.set(m[2], { path: m[1], id: m[2], title });
  }
  return [...out.values()];
}

export function parseOfficePage(html: string, host: string, provinceSlug: string, today: string, newest: number): EventRecord[] {
  const out = new Map<string, EventRecord>();
  for (const m of html.matchAll(POST)) {
    const event = parseHeadline((stripHtml(m[3]) ?? '').replace(/\s+/g, ' ').trim(), today, Number(m[2]) > newest - RECENT_POSTS);
    if (!event || out.has(m[2])) continue;
    out.set(m[2], record(m[2], event, provinceSlug, `${host}${m[1]}`, today));
  }
  return [...out.values()];
}

/**
 * Two offices at a time with a pause between pages: they share one server, which stops
 * answering when asked faster. Random order, so a slow day never always hits the same
 * provinces; offices that failed get one more try at the end.
 */
export async function fetchProvinceNews(today: string, slugs: string[]): Promise<EventRecord[]> {
  const pause = (ms: number) => new Promise((resume) => setTimeout(resume, ms));
  let queue = slugs
    .filter((slug) => slug !== 'bangkok')
    .map((slug) => ({ slug, at: Math.random() }))
    .sort((a, b) => a.at - b.at)
    .map(({ slug }) => slug);
  let failed: string[] = [];
  const pages: Array<{ html: string; host: string; slug: string }> = [];
  let reached = 0;
  let missesInARow = 0;
  let retrying = false;
  async function worker() {
    // All offices share a server: if it is down, stop asking instead of using up the job's time.
    for (let slug = queue.shift(); slug && missesInARow < 8; slug = queue.shift()) {
      const host = officeHost(slug);
      try {
        for (const page of PAGES) {
          const response = await fetch(host + page, { headers: UA, signal: AbortSignal.timeout(30_000) });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          await pause(700);
          pages.push({ html: await response.text(), host, slug });
        }
        reached += 1;
        missesInARow = 0;
      } catch (error) {
        failed.push(slug);
        missesInARow += 1;
        await pause(5_000);
        if (retrying) console.error(`[events] ${slug} office skipped: ${error instanceof Error ? error.message : error}`);
      }
    }
  }
  await Promise.all([worker(), worker()]);
  if (failed.length > 0 && missesInARow < 8) {
    retrying = true;
    [queue, failed] = [failed, []];
    await pause(30_000);
    await Promise.all([worker(), worker()]);
  }
  console.log(`[events] ${reached} provincial offices read`);
  if (reached < 30) throw new Error(`only ${reached} offices answered`);
  const newest = Math.max(...pages.map((p) => newestPost(p.html)));
  const events = pages.flatMap((p) => parseOfficePage(p.html, p.host, p.slug, today, newest));
  const toOpen = new Map(pages.flatMap((p) => undatedPosts(p.html, today, newest).map((post) => [post.id, { ...post, host: p.host, slug: p.slug }] as const)));
  let opened = 0;
  let missedInARow = 0;
  for (const post of [...toOpen.values()].slice(0, MAX_ARTICLES)) {
    if (missedInARow >= 5) break;
    const url = post.host + post.path;
    const html = await fetch(url, { headers: UA, signal: AbortSignal.timeout(15_000) })
      .then((r) => (r.ok ? r.text() : null))
      .catch(() => null);
    await pause(700);
    missedInARow = html ? 0 : missedInARow + 1;
    if (!html) continue;
    opened += 1;
    const event = parseArticle(post.title, html, today);
    if (event) events.push(record(post.id, event, post.slug, url, today));
  }
  console.log(`[events] ${opened} of ${toOpen.size} undated posts opened`);
  return [...new Map(events.map((e) => [e.id, e])).values()];
}
