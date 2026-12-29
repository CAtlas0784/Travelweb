import { describe, expect, it } from 'vitest';
import { mergePlaces } from '@/lib/data-sources/merge-places';
import type { PlaceRecord } from '@/lib/data-sources/types';

function place(id: string, overrides: Partial<PlaceRecord> = {}): PlaceRecord {
  return {
    id: `tat-open-catalog:${id}`,
    slug: `place-${id}`,
    nameTh: `สถานที่ ${id}`,
    nameEn: null,
    descriptionTh: null,
    descriptionEn: null,
    categorySlugs: [],
    provinceSlug: 'nan',
    districtNameTh: null,
    subdistrictNameTh: null,
    latitude: 18.8,
    longitude: 100.8,
    addressTh: null,
    websiteUrl: null,
    phone: null,
    openingHoursRaw: null,
    admissionRaw: null,
    images: [],
    sourceSlug: 'tat-open-catalog',
    lastUpdated: null,
    dataStatus: 'official',
    ...overrides,
  };
}

const photo = { url: 'https://upload.wikimedia.org/a.jpg', alt: null, credit: 'x' };
const wikipedia = { lang: 'th', title: 'ก', url: 'https://th.wikipedia.org/wiki/ก', extract: 'ก' };
const found = { images: [photo], wikipedia, geoEnrichedAt: '2026-12-23', photoSearchedAt: '2026-12-28' };

describe('mergePlaces', () => {
  it('changes nothing when TAT sends the same list', () => {
    const existing = [place('1', found), place('2')];
    const result = mergePlaces(existing, [place('1'), place('2')]);
    expect(result.places).toEqual(existing);
    expect([result.added.length, result.changed, result.removed]).toEqual([0, 0, 0]);
  });

  it('keeps photos and summaries when TAT changes the text, and leaves only new places to look up', () => {
    const result = mergePlaces([place('1', found)], [place('1', { phone: '02' }), place('2')]);
    expect(result.places[0]).toEqual(place('1', { ...found, phone: '02' }));
    expect(result.changed).toBe(1);
    expect(result.added.map((p) => p.id)).toEqual(['tat-open-catalog:2']);
    expect(result.places.filter((p) => !p.geoEnrichedAt)).toHaveLength(1);
  });

  it('looks a place up again after it moved, and keeps its photo meanwhile', () => {
    const [moved] = mergePlaces([place('1', found)], [place('1', { latitude: 18.9 })]).places;
    expect(moved.images).toEqual([photo]);
    expect(moved.geoEnrichedAt).toBeUndefined();
  });

  it('keeps the address of a known place when a new one has the same name', () => {
    const existing = [place('1', { slug: 'big-tree' })];
    const incoming = [place('9', { slug: 'big-tree' }), place('1', { slug: 'big-tree-2' })];
    expect(mergePlaces(existing, incoming).places.map((p) => p.slug)).toEqual(['big-tree-2', 'big-tree']);
  });

  it('pairs ids that TAT lists twice', () => {
    const existing = [place('1', { slug: 'a', ...found }), place('1', { slug: 'a-2' })];
    const result = mergePlaces(existing, [place('1', { slug: 'a' }), place('1', { slug: 'a-2' })]);
    expect(result.places).toEqual(existing);
  });

  it('refuses an empty, shortened or unmatched download', () => {
    const existing = Array.from({ length: 20 }, (_, i) => place(String(i), found));
    expect(() => mergePlaces(existing, [])).toThrow();
    expect(() => mergePlaces(existing, existing.slice(0, 17))).toThrow();
    expect(() => mergePlaces(existing, existing.map((p) => ({ ...p, provinceSlug: null })))).toThrow();
  });
});
