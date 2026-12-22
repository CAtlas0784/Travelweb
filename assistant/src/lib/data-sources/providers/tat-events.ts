/**
 * TAT Open Data Catalog — tourism activities (dataset `tourismactivity`).
 *
 * The export holds ~20,000 activities back to 2008 but was last refreshed in
 * June 2026, so few future ones have a date in it. It therefore feeds two lists:
 *   - `dated`: activities that have not ended yet, with their real dates
 *   - `recurring`: activities held in ≥ 3 different years, most recently 2025 or
 *     later. Only the usual MONTH is kept — this year's date is never guessed.
 * Field names in the file are upper-case.
 */

import { downloadResource, packageShow, pickResource } from '../adapters/ckan';
import { sanitizeUrl, stripHtml } from '../normalizers/text';
import type { EventKind, EventRecord, RecurringEvent } from '../types';

const CKAN_BASE = 'https://datacatalog.tat.or.th';
export const TAT_EVENTS_URL = `${CKAN_BASE}/dataset/tourismactivity`;
const MAX_DAYS = 120; // longer "events" are marketing campaigns, not something to attend

export interface TatActivity {
  SYSTEMPREVIOUSVERSIONID: string;
  NAME: string;
  TATEVENTTYPENAME?: string | null;
  DESCRIPTION?: string | null;
  STARTDATE: string;
  ENDDATE: string;
  TATEVENTPLACEDETAIL?: string | null;
  PROVINCE?: string | null;
  WEBSITE?: string | null;
  FACEBOOK?: string | null;
}

/** Name without edition number and year, so yearly editions compare equal. */
export function editionlessName(name: string): string {
  return name
    .replace(/&[a-z]+;|&#\d+;/g, '')
    .replace(/ครั้งที่|ประจำปี|พ\.?\s?ศ\.?|ค\.?\s?ศ\.?|ปี(?=\s*[0-9๐-๙])/g, '')
    .replace(/[0-9๐-๙\s"'“”‘’()#.,/&:;–—-]/g, '')
    .toLowerCase();
}

export function kindFor(name: string, typeName: string | null | undefined): EventKind {
  if (/countdown|เคาน?ท?์?ดาวน์|เคานต์ดาวน์/i.test(name)) return 'countdown';
  if (/ดอกไม้|ไม้ดอก|ทุ่ง|บาน/.test(name)) return 'flower';
  if (/วิ่ง|มาราธอน|marathon|run\b|จักรยาน|กีฬา|ไตรกีฬา/i.test(name)) return 'sport';
  if (/อาหาร|กุ้ง|ปู|ปลา|ผลไม้|กิน|ชิม|food/i.test(name)) return 'food';
  return /เทศกาล|ประเพณี/.test(typeName ?? '') || /เทศกาล|ประเพณี|งานกาชาด/.test(name) ? 'festival' : 'other';
}

const days = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / 86_400_000;

export function normalizeActivities(
  rows: TatActivity[],
  today: string,
  resolveProvince: (nameTh: string) => string | null,
): { dated: EventRecord[]; recurring: RecurringEvent[] } {
  const dated: EventRecord[] = [];
  const groups = new Map<string, { rows: TatActivity[]; provinceSlug: string }>();

  for (const row of rows) {
    const name = stripHtml(row.NAME)?.replace(/\s+/g, ' ').trim();
    const provinceSlug = row.PROVINCE ? resolveProvince(row.PROVINCE) : null;
    if (!name || !provinceSlug || !row.STARTDATE || !row.ENDDATE) continue;
    if (row.ENDDATE < row.STARTDATE || days(row.STARTDATE, row.ENDDATE) > MAX_DAYS) continue;

    if (row.ENDDATE >= today) {
      dated.push({
        id: `tat-${row.SYSTEMPREVIOUSVERSIONID}`,
        nameTh: name.slice(0, 120),
        provinceSlug,
        start: row.STARTDATE,
        end: row.ENDDATE,
        venue: stripHtml(row.TATEVENTPLACEDETAIL)?.slice(0, 160) ?? null,
        kind: kindFor(name, row.TATEVENTTYPENAME),
        url: sanitizeUrl(row.WEBSITE) ?? sanitizeUrl(row.FACEBOOK) ?? TAT_EVENTS_URL,
        sourceName: 'ททท. Open Data',
        free: null,
        descriptionTh: stripHtml(row.DESCRIPTION)?.slice(0, 300) ?? null,
        checkedAt: today,
      });
    }
    const key = `${editionlessName(name)}|${provinceSlug}`;
    if (key.indexOf('|') < 6) continue; // too short to identify a yearly event
    const group = groups.get(key);
    if (group) group.rows.push(row);
    else groups.set(key, { rows: [row], provinceSlug });
  }

  const recurring: RecurringEvent[] = [];
  for (const { rows: editions, provinceSlug } of groups.values()) {
    const years = [...new Set(editions.map((r) => Number(r.STARTDATE.slice(0, 4))))].sort();
    if (years.length < 3 || years[years.length - 1] < 2025) continue;
    const latest = editions.reduce((a, b) => (a.STARTDATE > b.STARTDATE ? a : b));
    const months = editions.map((r) => Number(r.STARTDATE.slice(5, 7)));
    const month = months.sort(
      (a, b) => months.filter((m) => m === b).length - months.filter((m) => m === a).length,
    )[0];
    // An event that wanders across the year has no "usual month".
    if (months.filter((m) => m === month).length / months.length < 0.6) continue;
    const name = stripHtml(latest.NAME)!.replace(/\s+/g, ' ').trim();
    recurring.push({
      id: `yearly-${latest.SYSTEMPREVIOUSVERSIONID}`,
      nameTh: name.replace(/\s*(ประจำปี\s*)?(พ\.?ศ\.?\s*)?(25[0-9]{2}|20[0-9]{2}|๒๕[๐-๙]{2})/g, '').replace(/\s*ครั้งที่\s*[0-9๐-๙]+/g, '').replace(/\s+(ประจำปี|ปี|[0-9๐-๙]{2})\s*$/, '').trim().slice(0, 120),
      provinceSlug,
      month,
      years,
      lastStart: latest.STARTDATE,
      lastEnd: latest.ENDDATE,
      venue: stripHtml(latest.TATEVENTPLACEDETAIL)?.slice(0, 160) ?? null,
      kind: kindFor(name, latest.TATEVENTTYPENAME),
    });
  }
  dated.sort((a, b) => a.start.localeCompare(b.start));
  recurring.sort((a, b) => b.years.length - a.years.length || a.id.localeCompare(b.id));
  return { dated, recurring };
}

export async function fetchActivities(): Promise<{ rows: TatActivity[]; sourceUpdated: string | null }> {
  const resource = pickResource(await packageShow(CKAN_BASE, 'tourismactivity'), 'json');
  if (!resource?.url) throw new Error('tourismactivity has no JSON resource');
  const parsed = JSON.parse((await downloadResource(resource.url)).replace(/^\uFEFF/, '')) as Record<string, unknown>;
  const rows = Object.values(parsed).find(Array.isArray) as TatActivity[] | undefined;
  if (!rows) throw new Error('unexpected activity file structure');
  return { rows, sourceUpdated: resource.last_modified?.slice(0, 10) ?? null };
}
