import { describe, expect, it } from 'vitest';
import {
  getCategoryTree,
  getPlaceBySlug,
  getPlatformCounts,
  getProvinceBySlug,
  getRegionsWithProvinces,
  getSnapshotMeta,
  hasPlacesData,
  listPlaces,
} from '@/lib/data-sources/store';

/**
 * Store tests run against the REAL committed snapshot (src/data/*.json.gz)
 * — the same data production serves. If the snapshot has not been built
 * these tests fail loudly, which is the honest outcome.
 */

describe('snapshot store (real committed dataset)', () => {
  it('reports a non-empty snapshot', () => {
    expect(hasPlacesData()).toBe(true);
    const meta = getSnapshotMeta();
    expect(meta.places).toBeGreaterThan(5000);
    // The TAT dataset covers every Thai province — verified at import time.
    expect(meta.provinces).toBe(77);
  });

  describe('listPlaces', () => {
    it('paginates deterministically', () => {
      const page1 = listPlaces({ page: 1, pageSize: 10 });
      const page2 = listPlaces({ page: 2, pageSize: 10 });
      expect(page1.places).toHaveLength(10);
      expect(page1.hasMore).toBe(true);
      expect(page1.total).toBeGreaterThan(1000);
      const ids1 = new Set(page1.places.map((p) => p.id));
      for (const place of page2.places) {
        expect(ids1.has(place.id)).toBe(false);
      }
    });

    it('clamps oversized pages and rejects invalid pages', () => {
      const huge = listPlaces({ page: 5, pageSize: 999 });
      expect(huge.places.length).toBeLessThanOrEqual(48);
      const invalid = listPlaces({ page: -3, pageSize: 0 });
      expect(invalid.page).toBe(1);
      expect(invalid.pageSize).toBe(1);
    });

    it('filters by province', () => {
      const province = getProvinceBySlug('uthai-thani');
      expect(province).not.toBeNull();
      const listing = listPlaces({ provinceSlug: 'uthai-thani' });
      expect(listing.total).toBe(province!.placeCount);
      expect(listing.places.every((p) => p.provinceSlug === 'uthai-thani')).toBe(true);
    });

    it('filters by region (all provinces inside)', () => {
      const regions = getRegionsWithProvinces();
      const north = regions.find((r) => r.slug === 'north');
      expect(north).toBeDefined();
      const listing = listPlaces({ regionSlug: 'north' });
      const northProvinceSlugs = new Set(north!.provinces.map((p) => p.slug));
      expect(
        listing.places.every((p) => p.provinceSlug !== null && northProvinceSlugs.has(p.provinceSlug)),
      ).toBe(true);
    });

    it('filters by root category including children', () => {
      const roots = getCategoryTree();
      expect(roots.length).toBeGreaterThan(0);
      const root = roots[0];
      const listing = listPlaces({ categorySlug: root.slug });
      expect(listing.total).toBe(root.placeCount);
      const primaryOrChild = new Set([root.slug, ...root.children.map((c) => c.slug)]);
      for (const place of listing.places) {
        expect(place.categorySlugs.some((slug) => primaryOrChild.has(slug))).toBe(true);
      }
    });

    it('returns an empty page for unknown filters instead of throwing', () => {
      expect(listPlaces({ provinceSlug: 'no-such-province' })).toMatchObject({ total: 0, places: [] });
      expect(listPlaces({ categorySlug: 'no-such-category' })).toMatchObject({ total: 0, places: [] });
    });

    it('searches Thai and English names', () => {
      const thai = listPlaces({ search: 'น้ำตก', pageSize: 20 });
      expect(thai.total).toBeGreaterThan(0);
      const english = listPlaces({ search: 'waterfall', pageSize: 20 });
      expect(english.total).toBeGreaterThan(0);
    });

    it('sorts by Thai name and by recency', () => {
      const byName = listPlaces({ sort: 'name', pageSize: 50 });
      const names = byName.places.map((p) => p.nameTh);
      const sortedNames = [...names].sort((a, b) => a.localeCompare(b, 'th'));
      expect(names.slice(0, 10)).toEqual(sortedNames.slice(0, 10));

      const byNewest = listPlaces({ sort: 'newest', pageSize: 50 });
      const dates = byNewest.places.map((p) => p.lastUpdated ?? '');
      const sortedDates = [...dates].sort((a, b) => b.localeCompare(a));
      expect(dates.slice(0, 10)).toEqual(sortedDates.slice(0, 10));
    });
  });

  describe('getPlaceBySlug', () => {
    it('returns full provenance for a known record', () => {
      const listing = listPlaces({ pageSize: 1 });
      const slug = listing.places[0].slug;
      const detail = getPlaceBySlug(slug);
      expect(detail).not.toBeNull();
      expect(detail!.source).not.toBeNull();
      expect(detail!.source!.license).toBe('Open Data Common');
      expect(detail!.source!.attribution.length).toBeGreaterThan(10);
      expect(detail!.sourceSlug).toBe('tat-open-catalog');
      expect(detail!.dataStatus).toBe('official');
    });

    it('includes related places that share a category or province', () => {
      const listing = listPlaces({ pageSize: 1, sort: 'relevance' });
      const detail = getPlaceBySlug(listing.places[0].slug)!;
      expect(detail.related.length).toBeGreaterThan(0);
      const relatedIds = new Set(detail.related.map((r) => r.id));
      expect(relatedIds.has(detail.id)).toBe(false);
    });

    it('returns null for unknown slugs', () => {
      expect(getPlaceBySlug('no-such-place-xyz')).toBeNull();
    });
  });

  describe('geo queries', () => {
    it('exposes 6 regions and 77 provinces', () => {
      const regions = getRegionsWithProvinces();
      expect(regions).toHaveLength(6);
      expect(regions.reduce((acc, r) => acc + r.provinces.length, 0)).toBe(77);
    });

    it('province lookup includes districts and a region', () => {
      const province = getProvinceBySlug('chiang-mai');
      expect(province).not.toBeNull();
      expect(province!.region).not.toBeNull();
      expect(province!.districts.length).toBeGreaterThan(0);
    });

    it('returns null for unknown provinces', () => {
      expect(getProvinceBySlug('atlantis')).toBeNull();
    });
  });

  describe('counts and categories', () => {
    it('platform counts are consistent with the snapshot', () => {
      const counts = getPlatformCounts();
      expect(counts.places).toBe(getSnapshotMeta().places);
      expect(counts.sources).toBeGreaterThan(0);
      expect(counts.categories).toBeGreaterThan(0);
    });

    it('category tree attaches children and counts', () => {
      const tree = getCategoryTree();
      const nature = tree.find((c) => c.slug === 'nature');
      expect(nature).toBeDefined();
      expect(nature!.children.length).toBeGreaterThan(0);
      expect(nature!.placeCount).toBeGreaterThan(0);
    });
  });
});
