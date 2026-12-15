/**
 * Preference-based place recommender (no external AI service).
 *
 * Reads a free-text request in Thai or English ("อยากไปทะเลเงียบ ๆ แถวภาคใต้",
 * "waterfall chiang mai with family"), finds the themes, provinces and regions
 * it mentions, and ranks real records by how well they match plus how complete
 * they are (a real photo and long description rank higher). Every suggestion
 * carries the reasons it matched, so the output is explainable and never
 * invented. The `recommend` function is the seam where an LLM-backed ranker
 * could replace the scoring later without touching the UI.
 */

import {
  completeness,
  getAllPlaces,
  getProvinceList,
} from '@/lib/data-sources/store';
import type { PlaceRecord } from '@/lib/data-sources/types';

export interface Theme {
  id: string;
  label: string;
  emoji: string;
  /** Words (lower-case, Thai or English) that select this theme. */
  words: string[];
  /** TAT category slugs that satisfy the theme. */
  categories: string[];
}

export const THEMES: Theme[] = [
  { id: 'sea', label: 'ทะเล เกาะ หาด', emoji: '🏝️', words: ['ทะเล', 'เกาะ', 'หาด', 'ชายหาด', 'ดำน้ำ', 'beach', 'sea', 'island'], categories: ['tat-type-19', 'tat-type-1'] },
  { id: 'mountain', label: 'ภูเขา จุดชมวิว', emoji: '⛰️', words: ['ภูเขา', 'ดอย', 'วิว', 'หมอก', 'ทะเลหมอก', 'เดินป่า', 'mountain', 'view', 'hike', 'trek'], categories: ['tat-type-13', 'tat-type-4'] },
  { id: 'waterfall', label: 'น้ำตก ธารน้ำ', emoji: '💦', words: ['น้ำตก', 'ธาร', 'น้ำพุร้อน', 'waterfall', 'hot spring'], categories: ['tat-type-9', 'tat-type-10', 'tat-type-14'] },
  { id: 'temple', label: 'วัด ศาสนสถาน', emoji: '🛕', words: ['วัด', 'ไหว้พระ', 'ทำบุญ', 'โบสถ์', 'มัสยิด', 'temple', 'shrine', 'pray'], categories: ['tat-type-36'] },
  { id: 'history', label: 'ประวัติศาสตร์ โบราณสถาน', emoji: '🏛️', words: ['ประวัติศาสตร์', 'โบราณ', 'วัง', 'พระราชวัง', 'อนุสาวรีย์', 'history', 'ancient', 'palace'], categories: ['tat-type-32', 'tat-type-39', 'tat-type-34', 'tat-type-38', 'tat-type-33'] },
  { id: 'museum', label: 'พิพิธภัณฑ์ เรียนรู้', emoji: '🖼️', words: ['พิพิธภัณฑ์', 'เรียนรู้', 'ศิลปะ', 'museum', 'art', 'learn'], categories: ['tat-type-35', 'tat-type-40', 'tat-type-17'] },
  { id: 'market', label: 'ตลาด ช้อปปิ้ง', emoji: '🛍️', words: ['ตลาด', 'ช้อป', 'ของฝาก', 'ถนนคนเดิน', 'market', 'shopping'], categories: ['tat-type-73'] },
  { id: 'family', label: 'ครอบครัว สวนสนุก สวนสัตว์', emoji: '🎡', words: ['ครอบครัว', 'เด็ก', 'สวนสนุก', 'สวนน้ำ', 'สวนสัตว์', 'family', 'kids', 'zoo', 'theme park'], categories: ['tat-type-68', 'tat-type-67', 'tat-type-69'] },
  { id: 'nature', label: 'ธรรมชาติ อุทยาน', emoji: '🌳', words: ['ธรรมชาติ', 'อุทยาน', 'ป่า', 'สัตว์ป่า', 'nature', 'national park', 'forest'], categories: ['tat-type-16', 'tat-type-2', 'tat-type-15', 'tat-type-12', 'tat-type-18', 'tat-type-7'] },
  { id: 'flowers', label: 'ทุ่งดอกไม้ ไร่สวน', emoji: '🌻', words: ['ดอกไม้', 'ไร่', 'สวน', 'ฟาร์ม', 'เกษตร', 'flower', 'farm', 'garden'], categories: ['tat-type-8', 'tat-type-65', 'tat-type-66'] },
  { id: 'wellness', label: 'สปา สุขภาพ', emoji: '🧘', words: ['สปา', 'นวด', 'พักผ่อน', 'สุขภาพ', 'เงียบ', 'spa', 'relax', 'wellness', 'quiet'], categories: ['tat-type-74', 'tat-type-10'] },
  { id: 'community', label: 'ชุมชน วิถีชีวิต', emoji: '🏘️', words: ['ชุมชน', 'วิถีชีวิต', 'หมู่บ้าน', 'โฮมสเตย์', 'community', 'village', 'local'], categories: ['tat-type-43', 'tat-type-44'] },
];

const REGION_WORDS: Array<{ slug: string; words: string[] }> = [
  { slug: 'north', words: ['ภาคเหนือ', 'เหนือ', 'north'] },
  { slug: 'northeast', words: ['อีสาน', 'ตะวันออกเฉียงเหนือ', 'northeast', 'isan'] },
  { slug: 'central', words: ['ภาคกลาง', 'central'] },
  { slug: 'east', words: ['ภาคตะวันออก', 'ตะวันออก', 'east'] },
  { slug: 'west', words: ['ภาคตะวันตก', 'ตะวันตก', 'west'] },
  { slug: 'south', words: ['ภาคใต้', 'ใต้', 'south'] },
];

export interface Recommendation {
  place: PlaceRecord;
  score: number;
  /** Plain-language reasons this record matched, shown to the user. */
  reasons: string[];
}

export interface RecommendResult {
  recommendations: Recommendation[];
  matchedThemes: Theme[];
  matchedProvinces: string[];
  matchedRegions: string[];
  /** Words in the request that matched nothing (for an honest "didn't understand"). */
  understood: boolean;
}

function description(place: PlaceRecord): string {
  return (place.wikipedia?.extract ?? place.descriptionTh ?? place.descriptionEn ?? '').toLowerCase();
}

export function recommend(rawQuery: string, limit = 9): RecommendResult {
  const q = rawQuery.toLowerCase().trim();
  const provinces = getProvinceList();

  const matchedThemes = THEMES.filter((t) => t.words.some((w) => q.includes(w)));
  const matchedProvinceRows = provinces.filter(
    (p) => q.includes(p.nameTh.toLowerCase()) || (p.nameEn && q.includes(p.nameEn.toLowerCase())),
  );
  const provinceSlugs = new Set(matchedProvinceRows.map((p) => p.slug));
  // A province name already implies its region; only add a region when no province matched.
  const matchedRegions =
    provinceSlugs.size === 0
      ? REGION_WORDS.filter((r) => r.words.some((w) => q.includes(w)))
      : [];
  const regionSlugs = new Set(matchedRegions.map((r) => r.slug));
  const provinceRegion = new Map(provinces.map((p) => [p.slug, p.regionSlug]));

  const themeCategories = new Map<string, Theme>();
  for (const theme of matchedThemes) for (const c of theme.categories) themeCategories.set(c, theme);

  // Remaining free words (≥3 chars) are matched against names/descriptions.
  const freeWords = q
    .split(/[\s,.;/]+/)
    .filter((w) => w.length >= 3)
    .filter(
      (w) =>
        !THEMES.some((t) => t.words.includes(w)) &&
        !matchedProvinceRows.some((p) => p.nameTh.toLowerCase() === w || p.nameEn?.toLowerCase() === w),
    );

  const understood = matchedThemes.length > 0 || provinceSlugs.size > 0 || regionSlugs.size > 0 || freeWords.length > 0;
  const results: Recommendation[] = [];

  if (understood) {
    for (const place of getAllPlaces()) {
      if (place.latitude === null) continue;
      const reasons: string[] = [];
      let score = 0;

      if (provinceSlugs.size > 0) {
        if (!place.provinceSlug || !provinceSlugs.has(place.provinceSlug)) continue;
        score += 5;
        reasons.push(matchedProvinceRows.find((p) => p.slug === place.provinceSlug)!.nameTh);
      } else if (regionSlugs.size > 0) {
        const region = place.provinceSlug ? provinceRegion.get(place.provinceSlug) : undefined;
        if (!region || !regionSlugs.has(region)) continue;
        score += 3;
      }

      if (themeCategories.size > 0) {
        const hit = place.categorySlugs.map((c) => themeCategories.get(c)).find(Boolean);
        if (hit) {
          score += 5;
          reasons.push(hit.label.split(' ')[0]);
        } else {
          const text = `${place.nameTh} ${place.nameEn ?? ''} ${description(place).slice(0, 400)}`.toLowerCase();
          const theme = matchedThemes.find((t) => t.words.some((w) => text.includes(w)));
          if (!theme) continue;
          score += 2;
          reasons.push(theme.label.split(' ')[0]);
        }
      }

      if (freeWords.length > 0) {
        const text = `${place.nameTh} ${place.nameEn ?? ''}`.toLowerCase();
        const body = description(place);
        const inName = freeWords.filter((w) => text.includes(w));
        const inBody = freeWords.filter((w) => !text.includes(w) && body.includes(w));
        if (themeCategories.size === 0 && provinceSlugs.size === 0 && regionSlugs.size === 0 && inName.length + inBody.length === 0) {
          continue;
        }
        score += inName.length * 4 + inBody.length * 1.5;
        if (inName.length > 0) reasons.push(`ชื่อตรงกับ "${inName[0]}"`);
      }

      if (place.images.length > 0) {
        score += 3;
        reasons.push('มีรูปจริง');
      }
      score += completeness(place) * 0.4;
      results.push({ place, score, reasons });
    }
    results.sort((a, b) => b.score - a.score || a.place.slug.localeCompare(b.place.slug));
  }

  // Keep variety: at most 3 per province when the request did not name a province.
  const out: Recommendation[] = [];
  const perProvince = new Map<string, number>();
  for (const r of results) {
    if (provinceSlugs.size === 0) {
      const key = r.place.provinceSlug ?? '-';
      if ((perProvince.get(key) ?? 0) >= 3) continue;
      perProvince.set(key, (perProvince.get(key) ?? 0) + 1);
    }
    out.push(r);
    if (out.length >= limit) break;
  }

  return {
    recommendations: out,
    matchedThemes,
    matchedProvinces: matchedProvinceRows.map((p) => p.nameTh),
    matchedRegions: matchedRegions.map((r) => r.slug),
    understood,
  };
}
