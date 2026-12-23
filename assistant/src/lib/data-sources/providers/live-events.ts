/**
 * Event sources that keep themselves up to date. No AI, no key.
 *
 * 1. Ministry of Culture calendar — official public API, documented at
 *    https://calendar.m-culture.go.th/event_api (GET, JSON, newest first).
 * 2. All Thai Event — every event page carries schema.org `Event` data and the
 *    site lists them in its sitemap; robots.txt allows reading. Only facts are
 *    taken (name, dates, venue, province), never its text or posters, and each
 *    card links back to the page.
 * 3. Eventpop — the public search endpoint the site itself declares for machines
 *    (schema.org SearchAction): concerts, parties and small ticketed events.
 * 4. Thailand Festival — the Tourism Authority's own calendar, through the list
 *    its page loads. Covers every province, small local events included.
 */

import { stripHtml } from '../normalizers/text';
import type { EventRecord } from '../types';
import { kindFor } from './tat-events';

export type ResolveProvince = (nameTh: string) => string | null;

const UA = { 'User-Agent': 'SiamAtlas-events/1.0 (student project; reads public event listings)' };
export const MCULTURE_API = 'https://calendar.m-culture.go.th/api/events';
const ALLTHAIEVENT = 'https://allthaievent.com';
/** Longer listings are standing activities, not something to plan a trip around. */
const MAX_DAYS = 125;

const isDate = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v);
const spanDays = (start: string, end: string) => (Date.parse(end) - Date.parse(start)) / 86_400_000;
/** One clean line. Sellers fill titles with emoji; the site shows none. */
const EMOJI = /[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\u{FE0F}\u{200D}\u{20E3}]/gu;
const tidy = (text: string | null | undefined, max: number) =>
  stripHtml(text)?.replace(EMOJI, (c) => (/[©®™]/.test(c) ? c : ' ')).replace(/\s+/g, ' ').trim().slice(0, max) || null;

function usable(start: string, end: string, today: string): boolean {
  return end >= start && end >= today && spanDays(start, end) <= MAX_DAYS;
}

// ---------------------------------------------------------------------------
// Ministry of Culture
// ---------------------------------------------------------------------------

/** The site's own province ids (from its filter menu). */
const MCULTURE_PROVINCES: Record<string, string> = {
  1: 'กรุงเทพมหานคร', 2: 'สมุทรปราการ', 3: 'นนทบุรี', 4: 'ปทุมธานี', 5: 'พระนครศรีอยุธยา', 6: 'อ่างทอง', 7: 'ลพบุรี',
  8: 'สิงห์บุรี', 9: 'ชัยนาท', 10: 'สระบุรี', 11: 'ชลบุรี', 12: 'ระยอง', 13: 'จันทบุรี', 14: 'ตราด', 15: 'ฉะเชิงเทรา',
  16: 'ปราจีนบุรี', 17: 'นครนายก', 18: 'สระแก้ว', 19: 'นครราชสีมา', 20: 'บุรีรัมย์', 21: 'สุรินทร์', 22: 'ศรีสะเกษ',
  23: 'อุบลราชธานี', 24: 'ยโสธร', 25: 'ชัยภูมิ', 26: 'อำนาจเจริญ', 27: 'บึงกาฬ', 28: 'หนองบัวลำภู', 29: 'ขอนแก่น',
  30: 'อุดรธานี', 31: 'เลย', 32: 'หนองคาย', 33: 'มหาสารคาม', 34: 'ร้อยเอ็ด', 35: 'กาฬสินธุ์', 36: 'สกลนคร', 37: 'นครพนม',
  38: 'มุกดาหาร', 39: 'เชียงใหม่', 40: 'ลำพูน', 41: 'ลำปาง', 42: 'อุตรดิตถ์', 43: 'แพร่', 44: 'น่าน', 45: 'พะเยา',
  46: 'เชียงราย', 47: 'แม่ฮ่องสอน', 48: 'นครสวรรค์', 49: 'อุทัยธานี', 50: 'กำแพงเพชร', 51: 'ตาก', 52: 'สุโขทัย',
  53: 'พิษณุโลก', 54: 'พิจิตร', 55: 'เพชรบูรณ์', 56: 'ราชบุรี', 57: 'กาญจนบุรี', 58: 'สุพรรณบุรี', 59: 'นครปฐม',
  60: 'สมุทรสาคร', 61: 'สมุทรสงคราม', 62: 'เพชรบุรี', 63: 'ประจวบคีรีขันธ์', 64: 'นครศรีธรรมราช', 65: 'กระบี่',
  66: 'พังงา', 67: 'ภูเก็ต', 68: 'สุราษฎร์ธานี', 69: 'ระนอง', 70: 'ชุมพร', 71: 'สงขลา', 72: 'สตูล', 73: 'ตรัง',
  74: 'พัทลุง', 75: 'ปัตตานี', 76: 'ยะลา', 77: 'นราธิวาส',
};
const SEMINAR = '6';

interface McultureEvent {
  event_id: string;
  event_category?: string | null;
  event_start: string;
  event_end: string;
  event_name_th: string;
  event_detail_th?: string | null;
  event_address?: string | null;
  event_province_id?: string | null;
  active?: string | null;
}

/** Descriptions arrive with their HTML escaped, sometimes twice. */
function unescapeHtml(text: string): string {
  let out = text;
  for (let i = 0; i < 2; i++) {
    out = out.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  }
  return out.replace(/&[nm]dash;/g, '–').replace(/&hellip;/g, '…').replace(/&(?:nbsp|bull|zwnj|zwsp);/g, ' ');
}

export function normalizeMculture(body: unknown, today: string, resolve: ResolveProvince): EventRecord[] {
  const rows = (body as { data?: unknown } | null)?.data;
  if (!Array.isArray(rows)) throw new Error('unexpected calendar response');
  return (rows as McultureEvent[]).flatMap((row) => {
    const name = tidy(unescapeHtml(row.event_name_th ?? ''), 140);
    if (!name || row.active === '0' || !isDate(row.event_start) || !isDate(row.event_end)) return [];
    const start = row.event_start.slice(0, 10);
    const end = row.event_end.slice(0, 10);
    const provinceSlug = resolve(MCULTURE_PROVINCES[row.event_province_id ?? ''] ?? '');
    if (!provinceSlug || !usable(start, end, today) || row.event_category === SEMINAR) return [];
    const detail = tidy(unescapeHtml(row.event_detail_th ?? ''), 160);
    return [
      {
        id: `mc-${row.event_id}`,
        nameTh: name,
        provinceSlug,
        start,
        end,
        venue: tidy(unescapeHtml(row.event_address ?? ''), 120),
        kind: kindFor(name, 'เทศกาล'),
        url: `https://calendar.m-culture.go.th/events/${row.event_id}`,
        sourceName: 'กระทรวงวัฒนธรรม',
        free: null,
        descriptionTh: detail && detail !== name ? detail : null,
        checkedAt: today,
      },
    ];
  });
}

/** Its server often refuses foreign networks for a while (HTTP 522), so ask a few times. */
export async function fetchMculture(today: string, resolve: ResolveProvince, tries = 4): Promise<EventRecord[]> {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(MCULTURE_API, { headers: UA, signal: AbortSignal.timeout(25_000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return normalizeMculture(await response.json(), today, resolve);
    } catch (error) {
      if (attempt >= tries) throw error;
      await new Promise((resume) => setTimeout(resume, 20_000));
    }
  }
}

// ---------------------------------------------------------------------------
// All Thai Event
// ---------------------------------------------------------------------------

interface SchemaEvent {
  '@type'?: string;
  name?: string;
  startDate?: string;
  endDate?: string;
  eventStatus?: string;
  isAccessibleForFree?: boolean;
  location?: { name?: string; address?: { addressRegion?: string } };
}

/** Industry fairs and conferences: listed by event sites, no use to a traveller. */
export function isTradeShow(name: string): boolean {
  if (/ประชุมวิชาการ/.test(name)) return true;
  return /\bexpo\b|\bsummit\b|conference|cargo|\brail\b|glassman|aviation|wedding|\bcme\b|webinar|สัมมนา|อบรม|ประชุม|ระบบราชการ/i.test(name) && !/travel|ท่องเที่ยว|food|พืชสวน|เที่ยว/i.test(name);
}

/** Courses, camps and tech meetups: ticket sites sell many, none are outings. */
export function isClass(name: string): boolean {
  return /เวิร์กช็อป|เวิร์คช็อป|workshop|หลักสูตร|ค่าย|ห้องเรียน|ข้อสอบ|การสอบ|สอบชิงทุน|เตรียมความพร้อม|\bcamp\b|\bclass\b|masterclass|interview|\btcas\b|meetup|networking|business matching|\bai\b|docker|\bmcp\b|coding|developer|\bpdpa\b|b2b|big talk|mini app/i.test(name);
}

export function parseSchemaEvent(html: string, url: string, today: string, resolve: ResolveProvince): EventRecord | null {
  for (const match of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)) {
    let data: SchemaEvent;
    try {
      data = JSON.parse(match[1]) as SchemaEvent;
    } catch {
      continue;
    }
    if (data['@type'] !== 'Event') continue;
    const name = tidy(data.name, 140);
    const provinceSlug = resolve(data.location?.address?.addressRegion ?? '');
    if (!name || !provinceSlug || !isDate(data.startDate)) return null;
    if (/Cancelled|Postponed/.test(data.eventStatus ?? '')) return null;
    const start = data.startDate.slice(0, 10);
    const end = isDate(data.endDate) ? data.endDate.slice(0, 10) : start;
    if (!usable(start, end, today)) return null;
    if (isTradeShow(name)) return null;
    return {
      id: `ate-${url.match(/event\/(\d+)/)?.[1] ?? name}`,
      nameTh: name,
      provinceSlug,
      start,
      end,
      venue: tidy(data.location?.name, 120),
      kind: kindFor(name, null),
      url,
      sourceName: 'All Thai Event',
      free: data.isAccessibleForFree === true ? true : null,
      descriptionTh: null,
      checkedAt: today,
    };
  }
  return null;
}

/** ~90 small pages, one at a time with a pause between them. */
export async function fetchAllThaiEvent(today: string, resolve: ResolveProvince): Promise<EventRecord[]> {
  const get = async (url: string) => {
    const response = await fetch(url, { headers: UA, signal: AbortSignal.timeout(20_000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.text();
  };
  const sitemap = await get(`${ALLTHAIEVENT}/sitemap.xml`);
  const urls = [...new Set([...sitemap.matchAll(/<loc>(https:\/\/allthaievent\.com\/event\/\d+\/)<\/loc>/g)].map((m) => m[1]))].slice(0, 400);
  if (urls.length === 0) throw new Error('no event pages in the sitemap');
  const events: EventRecord[] = [];
  let failed = 0;
  for (const url of urls) {
    try {
      const event = parseSchemaEvent(await get(url), url, today, resolve);
      if (event) events.push(event);
    } catch {
      failed += 1;
      if (failed > 10) throw new Error('too many pages failed');
    }
    await new Promise((resume) => setTimeout(resume, 700));
  }
  return events;
}

// ---------------------------------------------------------------------------
// Eventpop
// ---------------------------------------------------------------------------

const EVENTPOP_SEARCH = 'https://www.eventpop.me/api/public/events/search';
/** The endpoint needs a search word; together these cover most listings. */
const EVENTPOP_WORDS = ['2026', '2027', '2569', '2570', 'festival', 'concert', 'party', 'live', 'market', 'fest', 'tour', 'เทศกาล', 'งาน', 'คอนเสิร์ต', 'ตลาด', 'chiang mai', 'phuket', 'pattaya', 'bangkok'];
const EVENTPOP_PAGES = 4;

interface EventpopEvent {
  id: number;
  title: string;
  url: string;
  start_at: string | null;
  end_at: string | null;
  schedule_status?: string;
  location?: { kind?: string; name?: string | null; province?: string | null; country?: string | null } | null;
  price_range?: { min?: number | null; max?: number | null } | null;
}

export function normalizeEventpop(rows: EventpopEvent[], today: string, resolve: ResolveProvince): EventRecord[] {
  const thaiDay = (iso: string) => new Date(Date.parse(iso) + 7 * 3_600_000).toISOString().slice(0, 10);
  const horizon = `${Number(today.slice(0, 4)) + 1}-12-31`; // placeholder dates like 2125 exist
  return rows.flatMap((row) => {
    const name = tidy(row.title, 140);
    if (!name || !row.start_at || row.location?.kind === 'online' || (row.schedule_status ?? 'scheduled') !== 'scheduled') return [];
    const provinceSlug = resolve(row.location?.province ?? '');
    const start = thaiDay(row.start_at);
    const end = row.end_at ? thaiDay(row.end_at) : start;
    if (!provinceSlug || start > horizon || !usable(start, end, today) || isTradeShow(name) || isClass(name)) return [];
    const satang = row.price_range?.min;
    // Here "… Festival" in English is a beach party or concert, not a Thai festival.
    const guess = kindFor(name, null);
    const kind = guess === 'festival' && !/เทศกาล|ประเพณี|งานบุญ/.test(name) ? 'music' : guess;
    return [
      {
        id: `ep-${row.id}`,
        nameTh: name,
        provinceSlug,
        start,
        end,
        venue: tidy(row.location?.name, 120),
        kind,
        url: `https://www.eventpop.me/e/${row.id}`,
        sourceName: 'Eventpop',
        free: satang === 0 && !row.price_range?.max ? true : null,
        descriptionTh: null,
        ...(satang ? { priceFrom: Math.round(satang / 100) } : {}),
        checkedAt: today,
      },
    ];
  });
}

export async function fetchEventpop(today: string, resolve: ResolveProvince): Promise<EventRecord[]> {
  const byId = new Map<number, EventpopEvent>();
  for (const word of EVENTPOP_WORDS) {
    for (let page = 1; page <= EVENTPOP_PAGES; page++) {
      const response = await fetch(`${EVENTPOP_SEARCH}?q=${encodeURIComponent(word)}&page=${page}`, {
        headers: UA,
        signal: AbortSignal.timeout(20_000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const body = (await response.json()) as { events?: EventpopEvent[]; total?: number; per_page?: number };
      for (const event of body.events ?? []) byId.set(event.id, event);
      await new Promise((resume) => setTimeout(resume, 700));
      if (page * (body.per_page ?? 20) >= (body.total ?? 0)) break;
    }
  }
  return normalizeEventpop([...byId.values()], today, resolve);
}

// ---------------------------------------------------------------------------
// Thailand Festival (Tourism Authority of Thailand)
// ---------------------------------------------------------------------------

const TAT_FESTIVAL = 'https://www.thailandfestival.org';
const TAT_MONTHS_AHEAD = 5;

interface TatFestivalEvent {
  uuid: string;
  startDate?: string | null;
  endDate?: string | null;
  ticketType?: string | null;
  name?: string | null;
  location?: string | null;
  categoryName?: string | null;
  provinceName?: string | null;
}

export function normalizeTatFestival(body: unknown, today: string, resolve: ResolveProvince): EventRecord[] {
  const { blog, total } = (body ?? {}) as { blog?: unknown; total?: number };
  const rows = total === 0 ? [] : blog; // an empty month has blog: null
  if (!Array.isArray(rows)) throw new Error('unexpected calendar response');
  return (rows as TatFestivalEvent[]).flatMap((row) => {
    const name = tidy(row.name, 140);
    // "สุราษฎร์ธานี (เกาะสมุย เกาะเต่า เกาะพงัน)" → the province alone
    const provinceSlug = resolve((row.provinceName ?? '').replace(/\(.*$/, '').trim());
    if (!name || !provinceSlug || !/^[0-9a-f-]{36}$/.test(row.uuid) || !isDate(row.startDate)) return [];
    const start = row.startDate.slice(0, 10);
    const end = isDate(row.endDate) ? row.endDate.slice(0, 10) : start;
    // Hand-checked by TAT, so long ones (a four-month garden expo) are real events.
    if (end < start || end < today || spanDays(start, end) > 190 || isTradeShow(name)) return [];
    return [
      {
        id: `tf-${row.uuid}`,
        nameTh: name,
        provinceSlug,
        start,
        end,
        venue: tidy(row.location, 120),
        kind: kindFor(name, row.categoryName),
        url: `${TAT_FESTIVAL}/events/${row.uuid}`,
        sourceName: 'ททท. Thailand Festival',
        free: row.ticketType === 'free' ? true : null,
        descriptionTh: null,
        checkedAt: today,
      },
    ];
  });
}

export async function fetchTatFestival(today: string, resolve: ResolveProvince): Promise<EventRecord[]> {
  const byId = new Map<string, EventRecord>();
  const [year, month] = today.split('-').map(Number);
  for (let ahead = 0; ahead <= TAT_MONTHS_AHEAD; ahead++) {
    const at = new Date(Date.UTC(year, month - 1 + ahead, 1));
    for (let page = 1; page <= 5; page++) {
      const query = new URLSearchParams({ type: 'event', year: String(at.getUTCFullYear()), month: String(at.getUTCMonth() + 1), perPage: '100', page: String(page) });
      const response = await fetch(`${TAT_FESTIVAL}/api/blogs?${query}`, { headers: UA, signal: AbortSignal.timeout(20_000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const body = (await response.json()) as { total?: number };
      for (const event of normalizeTatFestival(body, today, resolve)) byId.set(event.id, event);
      await new Promise((resume) => setTimeout(resume, 700));
      if (page * 100 >= (body.total ?? 0)) break;
    }
  }
  return [...byId.values()];
}
