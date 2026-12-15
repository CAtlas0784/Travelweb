import { describe, expect, it } from 'vitest';
import { dedupePlaces } from '@/lib/data-sources/dedupe';
import { removeAmbiguousImages } from '@/lib/data-sources/image-clean';
import type { PlaceRecord } from '@/lib/data-sources/types';

function place(over: Partial<PlaceRecord>): PlaceRecord {
  return {
    id: over.slug ?? 'x',
    slug: 'x',
    nameTh: 'x',
    nameEn: null,
    descriptionTh: null,
    descriptionEn: null,
    categorySlugs: [],
    provinceSlug: 'nan',
    districtNameTh: null,
    subdistrictNameTh: null,
    latitude: 18.8,
    longitude: 100.7,
    addressTh: null,
    websiteUrl: null,
    phone: null,
    openingHoursRaw: null,
    admissionRaw: null,
    images: [],
    sourceSlug: 's',
    lastUpdated: null,
    dataStatus: 'official',
    ...over,
  };
}

describe('dedupePlaces', () => {
  it('keeps the more complete record of a same-name pair in the same spot', () => {
    const a = place({ slug: 'a', nameTh: 'จิม ทอมป์สัน ฟาร์ม', descriptionTh: 'long' });
    const b = place({ slug: 'b', nameTh: 'จิมทอมป์สันฟาร์ม', latitude: 18.801 });
    const { kept, dropped } = dedupePlaces([b, a], (p) => (p.descriptionTh ? 2 : 1));
    expect(kept.map((p) => p.slug)).toEqual(['a']);
    expect(dropped.get('b')?.slug).toBe('a');
  });

  it('does not merge same-named places in different provinces', () => {
    const a = place({ slug: 'a', nameTh: 'ศาลหลักเมือง', provinceSlug: 'nan' });
    const b = place({ slug: 'b', nameTh: 'ศาลหลักเมือง', provinceSlug: 'trat', latitude: 12.2, longitude: 102.5 });
    expect(dedupePlaces([a, b], () => 1).kept).toHaveLength(2);
  });
});

describe('removeAmbiguousImages', () => {
  const img = { url: 'https://x/shrine.jpg', alt: null, credit: null };
  it('drops a photo shared by places far apart, keeps one shared by near duplicates', () => {
    const far1 = place({ slug: 'f1', images: [img] });
    const far2 = place({ slug: 'f2', latitude: 13.7, longitude: 100.5, images: [img] });
    expect(removeAmbiguousImages([far1, far2])).toBe(2);

    const near1 = place({ slug: 'n1', images: [img] });
    const near2 = place({ slug: 'n2', latitude: 18.801, images: [img] });
    expect(removeAmbiguousImages([near1, near2])).toBe(0);
  });
});
