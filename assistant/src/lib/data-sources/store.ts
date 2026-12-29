/**
 * Snapshot store: the read layer for the database-free architecture.
 *
 * Loads the committed snapshots once per process (geo.json statically,
 * places.json.gz via fs+zlib so the 18 MB dataset ships as ~4 MB) and
 * answers every query in memory. All functions are pure given the
 * snapshot — unit-testable without network or environment.
 *
 * Future storage integration boundary: a database-backed store would
 * implement the same exported functions (see docs/FUTURE_FEATURES.md).
 */

import { haversineKm } from '@/lib/geo/distance';
import geoSnapshotJson from '@/data/geo.json';
import type {
  CategoryRecord,
  DistrictRecord,
  GeoSnapshot,
  PlaceRecord,
  PlacesSnapshot,
  ProvinceRecord,
  RegionRecord,
  SourceInfo,
} from './types';
import { DATA_SOURCE_REGISTRY } from './registry';
import { dedupePlaces } from './dedupe';
import { readSnapshotFile } from './snapshot-file';

const geoSnapshot = geoSnapshotJson as unknown as GeoSnapshot;

let placesSnapshotCache: PlacesSnapshot | null = null;

function loadPlacesSnapshot(): PlacesSnapshot {
  return placesSnapshotCache ?? setPlacesSnapshot(readSnapshotFile<PlacesSnapshot>('places.json.gz'));
}

/** Makes `raw` the dataset every query answers from (called directly in the browser). */
export function setPlacesSnapshot(raw: PlacesSnapshot): PlacesSnapshot {
  // Hide records that list the same place twice (kept reachable by their own URL).
  const { kept, dropped } = dedupePlaces(raw.places, completeness);
  droppedBySlug = new Map(
    raw.places.filter((p) => dropped.has(p.id)).map((p) => [p.slug, p] as const),
  );
  indexesCache = null;
  placesSnapshotCache = { ...raw, places: kept };
  return placesSnapshotCache;
}

/** Slugs of every openable place page, hidden duplicates included. */
export function getAllPlaceSlugs(): string[] {
  return [...getIndexes().bySlug.keys()];
}

const BROWSER_TEXT = 400; // what the recommender reads of a description
const clip = (text: string | null) => text?.slice(0, BROWSER_TEXT) ?? null;

/**
 * The dataset for the GitHub Pages build's visitors: everything lists, search,
 * recommendations and the planner use, without what only place pages show.
 */
export function getBrowserSnapshot(): PlacesSnapshot {
  const snapshot = loadPlacesSnapshot();
  return {
    ...snapshot,
    places: [...snapshot.places, ...droppedBySlug.values()].map((p) => ({
      ...p,
      descriptionTh: clip(p.descriptionTh),
      descriptionEn: p.descriptionTh ? null : clip(p.descriptionEn),
      subdistrictNameTh: null,
      addressTh: null,
      images: p.images.slice(0, 1),
      wikipedia: p.wikipedia && { ...p.wikipedia, extract: p.wikipedia.extract.slice(0, BROWSER_TEXT) },
      geoEnrichedAt: undefined,
    })),
  };
}

/** Duplicate records removed from lists but still openable at /places/<slug>. */
let droppedBySlug = new Map<string, PlaceRecord>();

/** True when a meaningful places snapshot exists (build ran successfully). */
export function hasPlacesData(): boolean {
  return loadPlacesSnapshot().places.length > 0;
}

export function getSnapshotMeta(): { generatedAt: string | null; places: number; provinces: number } {
  const places = loadPlacesSnapshot();
  return {
    generatedAt: places.places.length > 0 ? places.generatedAt : null,
    places: places.places.length,
    provinces: new Set(places.places.map((p) => p.provinceSlug).filter(Boolean)).size,
  };
}

// ---------------------------------------------------------------------------
// Indexes (built lazily on first query)
// ---------------------------------------------------------------------------

interface SnapshotIndexes {
  bySlug: Map<string, PlaceRecord>;
  byProvince: Map<string, PlaceRecord[]>;
  byCategory: Map<string, PlaceRecord[]>;
  provincesBySlug: Map<string, ProvinceRecord>;
  provincesByRegion: Map<string, ProvinceRecord[]>;
  regionsBySlug: Map<string, RegionRecord>;
  categoriesBySlug: Map<string, CategoryRecord>;
  sourcesBySlug: Map<string, SourceInfo>;
  districtsByProvince: Map<number, DistrictRecord[]>;
}

let indexesCache: SnapshotIndexes | null = null;

function getIndexes(): SnapshotIndexes {
  if (indexesCache) return indexesCache;
  const snapshot = loadPlacesSnapshot();

  const bySlug = new Map<string, PlaceRecord>();
  const byProvince = new Map<string, PlaceRecord[]>();
  const byCategory = new Map<string, PlaceRecord[]>();
  for (const [slug, place] of droppedBySlug) bySlug.set(slug, place);
  for (const place of snapshot.places) {
    bySlug.set(place.slug, place);
    if (place.provinceSlug) {
      const list = byProvince.get(place.provinceSlug);
      if (list) list.push(place);
      else byProvince.set(place.provinceSlug, [place]);
    }
    for (const slug of place.categorySlugs) {
      const list = byCategory.get(slug);
      if (list) list.push(place);
      else byCategory.set(slug, [place]);
    }
  }

  const provincesBySlug = new Map<string, ProvinceRecord>();
  const provincesByRegion = new Map<string, ProvinceRecord[]>();
  for (const province of geoSnapshot.provinces) {
    provincesBySlug.set(province.slug, province);
    const list = provincesByRegion.get(province.regionSlug);
    if (list) list.push(province);
    else provincesByRegion.set(province.regionSlug, [province]);
  }

  const regionsBySlug = new Map<string, RegionRecord>();
  for (const region of geoSnapshot.regions) {
    regionsBySlug.set(region.slug, region);
  }

  const categoriesBySlug = new Map<string, CategoryRecord>();
  for (const category of snapshot.categories) {
    categoriesBySlug.set(category.slug, category);
  }

  const sourcesBySlug = new Map<string, SourceInfo>();
  for (const source of [...snapshot.sources, ...DATA_SOURCE_REGISTRY]) {
    if (!sourcesBySlug.has(source.slug)) sourcesBySlug.set(source.slug, source);
  }

  const districtsByProvince = new Map<number, DistrictRecord[]>();
  for (const district of geoSnapshot.districts) {
    const list = districtsByProvince.get(district.provinceCode);
    if (list) list.push(district);
    else districtsByProvince.set(district.provinceCode, [district]);
  }

  indexesCache = {
    bySlug,
    byProvince,
    byCategory,
    provincesBySlug,
    provincesByRegion,
    regionsBySlug,
    categoriesBySlug,
    sourcesBySlug,
    districtsByProvince,
  };
  return indexesCache;
}

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

export type SortOption = 'relevance' | 'newest' | 'name';

export interface PlaceFilters {
  search?: string;
  provinceSlug?: string;
  regionSlug?: string;
  categorySlug?: string;
  sort?: SortOption;
  page?: number;
  pageSize?: number;
  featured?: boolean;
}

export interface PaginatedPlaces {
  places: PlaceRecord[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export function listPlaces(filters: PlaceFilters): PaginatedPlaces {
  const page = Math.max(filters.page ?? 1, 1);
  const pageSize = Math.min(Math.max(filters.pageSize ?? 12, 1), 48);

  let candidates: PlaceRecord[];
  const indexes = getIndexes();

  if (filters.provinceSlug) {
    candidates = indexes.byProvince.get(filters.provinceSlug) ?? [];
  } else if (filters.regionSlug) {
    const regionProvinces = indexes.provincesByRegion.get(filters.regionSlug) ?? [];
    candidates = regionProvinces.flatMap((p) => indexes.byProvince.get(p.slug) ?? []);
  } else if (filters.categorySlug) {
    // Category query includes child categories (e.g. tat-type-* under a root).
    const category = indexes.categoriesBySlug.get(filters.categorySlug);
    const wanted = new Set<string>([filters.categorySlug]);
    if (category) {
      for (const [slug, c] of indexes.categoriesBySlug) {
        if (c.parentSlug === category.slug) wanted.add(slug);
      }
    }
    const seen = new Set<string>();
    candidates = [];
    for (const slug of wanted) {
      for (const place of indexes.byCategory.get(slug) ?? []) {
        if (!seen.has(place.id)) {
          seen.add(place.id);
          candidates.push(place);
        }
      }
    }
  } else {
    candidates = loadPlacesSnapshot().places;
  }

  if (filters.featured) {
    // "Featured" in this version = has coordinates and rich content — a
    // deterministic quality signal, not a fabricated editorial flag.
    candidates = candidates.filter(
      (p) => p.latitude !== null && (p.descriptionTh !== null || p.descriptionEn !== null),
    );
  }

  if (filters.search) {
    const term = filters.search.trim().toLowerCase();
    if (term.length > 0) {
      candidates = candidates.filter(
        (p) =>
          p.nameTh.toLowerCase().includes(term) ||
          (p.nameEn ?? '').toLowerCase().includes(term) ||
          p.slug.includes(term.replace(/\s+/g, '-')),
      );
    }
  }

  // Working on a copy before sorting (filter/flatmap already produce fresh
  // arrays; the full-dataset path needs an explicit copy).
  const sorted = [...candidates];
  switch (filters.sort) {
    case 'name':
      sorted.sort((a, b) => a.nameTh.localeCompare(b.nameTh, 'th'));
      break;
    case 'newest':
      sorted.sort((a, b) => (b.lastUpdated ?? '').localeCompare(a.lastUpdated ?? ''));
      break;
    default:
      // Relevance: records with coordinates + descriptions are the most
      // complete; stable secondary sort keeps pages deterministic.
      sorted.sort((a, b) => completeness(b) - completeness(a) || a.slug.localeCompare(b.slug));
  }

  const total = sorted.length;
  const from = (page - 1) * pageSize;
  const slice = sorted.slice(from, from + pageSize);
  return { places: slice, total, page, pageSize, hasMore: from + pageSize < total };
}

/**
 * How complete a record is — drives default ordering and "featured". A real
 * photo and a long description weigh most: they are what makes a place worth
 * opening, so records that have them rise above bare name+pin entries.
 */
export function completeness(place: PlaceRecord): number {
  let score = 0;
  if (place.latitude !== null && place.longitude !== null) score += 2;
  const description = place.wikipedia?.extract ?? place.descriptionTh ?? place.descriptionEn ?? '';
  if (description) score += 1;
  if (description.length >= 200) score += 2;
  if (place.provinceSlug) score += 1;
  if (place.websiteUrl) score += 1;
  if (place.admissionRaw) score += 1;
  if (place.phone) score += 1;
  if (place.openingHoursRaw) score += 1;
  if (place.images.length > 0) score += 5;
  return score;
}

/** Every place in the snapshot (read-only; do not mutate). */
export function getAllPlaces(): readonly PlaceRecord[] {
  return loadPlacesSnapshot().places;
}

/** Provinces with their region slug, for matching free-text requests. */
export function getProvinceList(): readonly ProvinceRecord[] {
  return geoSnapshot.provinces;
}

/**
 * Places worth showing first: a real photo, a description long enough to be
 * useful, and real coordinates. A deterministic quality filter — never an
 * invented editorial pick. At most `perProvince` per province keeps the set
 * from collapsing into one tourist hub.
 */
export function getFeaturedPlaces(limit: number, perProvince = 2): PlaceRecord[] {
  const rich = loadPlacesSnapshot()
    .places.filter(
      (p) =>
        p.images.length > 0 &&
        p.latitude !== null &&
        (p.wikipedia?.extract ?? p.descriptionTh ?? '').length >= 120,
    )
    .sort((a, b) => completeness(b) - completeness(a) || a.slug.localeCompare(b.slug));
  const taken = new Map<string, number>();
  const out: PlaceRecord[] = [];
  for (const place of rich) {
    const key = place.provinceSlug ?? '-';
    if ((taken.get(key) ?? 0) >= perProvince) continue;
    taken.set(key, (taken.get(key) ?? 0) + 1);
    out.push(place);
    if (out.length >= limit) break;
  }
  return out;
}

export interface MapPoint {
  slug: string;
  nameTh: string;
  lat: number;
  lng: number;
  /** First photo URL; null when the place has none. */
  img: string | null;
  provinceName: string | null;
}

/**
 * Every place with coordinates, most complete first (a real photo, then a long
 * description...). The homepage map shows them in this order as the user zooms
 * in, so the best places appear first and more appear as there is room.
 */
export function getMapPoints(): MapPoint[] {
  const provinces = new Map(geoSnapshot.provinces.map((p) => [p.slug, p.nameTh]));
  return loadPlacesSnapshot()
    .places.filter((p) => p.latitude !== null && p.longitude !== null)
    .sort((a, b) => completeness(b) - completeness(a) || a.slug.localeCompare(b.slug))
    .map((p) => ({
      slug: p.slug,
      nameTh: p.nameTh,
      lat: Math.round((p.latitude as number) * 10_000) / 10_000,
      lng: Math.round((p.longitude as number) * 10_000) / 10_000,
      img: p.images[0]?.url.split('?')[0] ?? null,
      provinceName: p.provinceSlug ? (provinces.get(p.provinceSlug) ?? null) : null,
    }));
}

export function countPlacesWithPhotos(): number {
  return loadPlacesSnapshot().places.filter((p) => p.images.length > 0).length;
}

export interface PlaceDetail extends PlaceRecord {
  province: ProvinceRecord | null;
  region: RegionRecord | null;
  districtNamesTh: string[];
  categories: CategoryRecord[];
  source: SourceInfo | null;
  related: PlaceRecord[];
}

export function getPlaceBySlug(slug: string): PlaceDetail | null {
  const indexes = getIndexes();
  const place = indexes.bySlug.get(slug);
  if (!place) return null;

  const province = place.provinceSlug ? (indexes.provincesBySlug.get(place.provinceSlug) ?? null) : null;
  const region = province ? (indexes.regionsBySlug.get(province.regionSlug) ?? null) : null;
  const categories = place.categorySlugs
    .map((slug) => indexes.categoriesBySlug.get(slug))
    .filter((c): c is CategoryRecord => Boolean(c));

  // Related: same primary category or same province, most complete first.
  const primaryCategory = place.categorySlugs[0];
  const relatedPool = new Map<string, PlaceRecord>();
  if (primaryCategory) {
    for (const candidate of indexes.byCategory.get(primaryCategory) ?? []) {
      if (candidate.id !== place.id) relatedPool.set(candidate.id, candidate);
    }
  }
  if (province) {
    for (const candidate of indexes.byProvince.get(province.slug) ?? []) {
      if (candidate.id !== place.id) relatedPool.set(candidate.id, candidate);
    }
  }
  const related = [...relatedPool.values()]
    .sort((a, b) => completeness(b) - completeness(a))
    .slice(0, 4);

  return {
    ...place,
    province,
    region,
    districtNamesTh: province
      ? (indexes.districtsByProvince.get(province.code) ?? []).map((d) => d.nameTh)
      : [],
    categories,
    source: indexes.sourcesBySlug.get(place.sourceSlug) ?? null,
    related,
  };
}

// ---------------------------------------------------------------------------
// Geo + taxonomy + sources
// ---------------------------------------------------------------------------

export interface RegionWithProvinces extends RegionRecord {
  provinces: ProvinceRecord[];
  placeCount: number;
}

export function getRegionsWithProvinces(): RegionWithProvinces[] {
  const indexes = getIndexes();
  return geoSnapshot.regions.map((region) => {
    const provinces = indexes.provincesByRegion.get(region.slug) ?? [];
    return {
      ...region,
      provinces,
      placeCount: provinces.reduce(
        (acc, province) => acc + (indexes.byProvince.get(province.slug)?.length ?? 0),
        0,
      ),
    };
  });
}

export function getProvinceBySlug(
  slug: string,
): { province: ProvinceRecord; region: RegionRecord | null; districts: DistrictRecord[]; placeCount: number } | null {
  const indexes = getIndexes();
  const province = indexes.provincesBySlug.get(slug);
  if (!province) return null;
  return {
    province,
    region: indexes.regionsBySlug.get(province.regionSlug) ?? null,
    districts: (indexes.districtsByProvince.get(province.code) ?? []).sort((a, b) =>
      a.nameTh.localeCompare(b.nameTh, 'th'),
    ),
    placeCount: indexes.byProvince.get(slug)?.length ?? 0,
  };
}

export interface CategoryWithChildren extends CategoryRecord {
  children: CategoryRecord[];
  placeCount: number;
}

export function getCategoryTree(): CategoryWithChildren[] {
  const indexes = getIndexes();
  const snapshot = loadPlacesSnapshot();
  const roots = snapshot.categories.filter((c) => !c.parentSlug);
  // A place carries both its root and child category, so counts must be
  // deduplicated by place id (listPlaces does the same when filtering).
  const count = (slug: string): number => {
    const ids = new Set<string>();
    const collect = (categorySlug: string) => {
      for (const place of indexes.byCategory.get(categorySlug) ?? []) ids.add(place.id);
    };
    collect(slug);
    for (const child of snapshot.categories) {
      if (child.parentSlug === slug) collect(child.slug);
    }
    return ids.size;
  };
  return roots.map((root) => ({
    ...root,
    children: snapshot.categories.filter((c) => c.parentSlug === root.slug),
    placeCount: count(root.slug),
  }));
}

export function getActiveSources(): SourceInfo[] {
  const snapshot = loadPlacesSnapshot();
  const active = snapshot.sources.filter((s) => s.status === 'active');
  if (active.length === 0) {
    return DATA_SOURCE_REGISTRY.filter((s) => s.status === 'active');
  }
  return active;
}

export function getAllSources(): SourceInfo[] {
  return DATA_SOURCE_REGISTRY;
}

export interface TopProvince {
  slug: string;
  nameTh: string;
  regionName: string;
  count: number;
}

/** Provinces ranked by verified place count (drives the homepage atlas-index). */
export function getTopProvinces(limit: number): TopProvince[] {
  const indexes = getIndexes();
  const snapshot = loadPlacesSnapshot();
  const counts = new Map<string, number>();
  for (const place of snapshot.places) {
    if (!place.provinceSlug) continue;
    counts.set(place.provinceSlug, (counts.get(place.provinceSlug) ?? 0) + 1);
  }
  const rows: TopProvince[] = [];
  for (const [slug, count] of counts) {
    const province = indexes.provincesBySlug.get(slug);
    if (!province) continue;
    rows.push({
      slug,
      nameTh: province.nameTh,
      regionName: indexes.regionsBySlug.get(province.regionSlug)?.nameEn ?? '',
      count,
    });
  }
  return rows.sort((a, b) => b.count - a.count).slice(0, limit);
}

export interface NearbyPlace extends PlaceRecord {
  /** Straight-line distance in km — always labeled as approximate. */
  distanceKm: number;
}

/**
 * Verified places nearest to a given record, by straight-line distance
 * (haversine over real coordinates). Among near candidates, same-province
 * records rank first so trip planning stays geographically coherent.
 */
export function getNearbyPlaces(place: PlaceRecord, limit = 6): NearbyPlace[] {
  if (place.latitude === null || place.longitude === null) return [];
  const snapshot = loadPlacesSnapshot();

  const scored = snapshot.places
    .filter(
      (candidate) =>
        candidate.id !== place.id &&
        candidate.latitude !== null &&
        candidate.longitude !== null,
    )
    .map((candidate) => ({
      place: candidate,
      distanceKm: haversineKm(
        place.latitude!,
        place.longitude!,
        candidate.latitude!,
        candidate.longitude!,
      ),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm);

  const nearest = scored[0];
  if (!nearest) return [];
  const cutoff = Math.max(nearest.distanceKm * 1.5, 20);

  return scored
    .filter((s) => s.distanceKm <= cutoff)
    .sort(
      (a, b) =>
        Number(b.place.provinceSlug === place.provinceSlug) -
          Number(a.place.provinceSlug === place.provinceSlug) ||
        a.distanceKm - b.distanceKm,
    )
    .slice(0, limit)
    .map((s) => ({ ...s.place, distanceKm: Math.round(s.distanceKm * 10) / 10 }));
}

export interface PlatformCounts {
  places: number;
  provinces: number;
  categories: number;
  sources: number;
}

export function getPlatformCounts(): PlatformCounts {
  const snapshot = loadPlacesSnapshot();
  return {
    places: snapshot.places.length,
    provinces: new Set(snapshot.places.map((p) => p.provinceSlug).filter(Boolean)).size,
    categories: snapshot.categories.filter((c) => !c.parentSlug).length,
    sources: snapshot.sources.filter((s) => s.status === 'active').length,
  };
}
