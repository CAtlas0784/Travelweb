import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  buildCategories,
  createTatCatalogProvider,
  rootCategoryForLabel,
  type TatAttractionRecord,
} from '@/lib/data-sources/providers/tat-catalog';

type Raw = TatAttractionRecord;

function rawRecord(overrides: Partial<Raw> = {}): Raw {
  return {
    ATT_ID: 'TEST001',
    ATT_NAME_TH: 'ทดสอบ',
    ATT_NAME_EN: 'Test Place',
    ATT_DETAIL_TH: '<p>คำอธิบาย</p>',
    ATT_DETAIL_EN: null,
    ATT_ADDRESS: null,
    ATT_TEL: null,
    ATT_WEBSITE: null,
    ATT_START_END: null,
    ATT_FEE_TH: null,
    ATT_FEE_EN: null,
    ATT_LOCATION: null,
    ATT_CATEGORY: 2,
    ATT_TYPE: 43,
    ATT_UPDATED_DATE: null,
    PROVINCE_NAME_TH: 'อุทัยธานี',
    DISTRICT_NAME_TH: null,
    SUBDISTRICT_NAME_TH: null,
    ATT_CATEGORY_LABEL: 'แหล่งท่องเที่ยวทางธรรมชาติ',
    ATT_TYPE_LABEL: null,
    ...overrides,
  };
}

const CKAN_PACKAGE_RESPONSE = {
  success: true,
  result: {
    name: 'tourist-attraction',
    resources: [
      { id: 'r1', format: 'CSV', url: 'https://datacatalog.tat.or.th/x.csv' },
      { id: 'r2', format: 'JSON', url: 'https://datacatalog.tat.or.th/attraction.json', size: 100 },
    ],
  },
};

const DATASET_RESPONSE = {
  'SELECT ...': [
    rawRecord(),
    rawRecord({ ATT_ID: 'TEST002', ATT_NAME_TH: null }), // filtered out (no name)
    rawRecord({ ATT_ID: 'TEST003', ATT_FEE_TH: 0 as unknown as string }), // numeric fee field
    rawRecord({ ATT_ID: 'TEST004', ATT_NAME_EN: 'Test Place' }), // duplicate English name → unique slug
  ],
};

function fetchMockFor(url: string): Promise<Response> {
  if (url.includes('package_show')) {
    return Promise.resolve(new Response(JSON.stringify(CKAN_PACKAGE_RESPONSE), { status: 200 }));
  }
  return Promise.resolve(new Response(JSON.stringify(DATASET_RESPONSE), { status: 200 }));
}

describe('TAT catalog provider', () => {
  describe('rootCategoryForLabel', () => {
    it('maps the three official TAT category labels', () => {
      expect(rootCategoryForLabel('แหล่งท่องเที่ยวทางธรรมชาติ')?.slug).toBe('nature');
      expect(rootCategoryForLabel('แหล่งท่องเที่ยวทางประวัติศาสตร์ และวัฒนธรรม')?.slug).toBe('history-culture');
      expect(rootCategoryForLabel('แหล่งท่องเที่ยวสำหรับกิจกรรมพิเศษ นันทนาการ และความสนใจพิเศษ')?.slug).toBe('activities');
    });

    it('returns null for unknown labels instead of guessing', () => {
      expect(rootCategoryForLabel('unknown category')).toBeNull();
      expect(rootCategoryForLabel(null)).toBeNull();
    });
  });

  describe('buildCategories', () => {
    it('creates root + child categories from records', () => {
      const records = [
        rawRecord({ ATT_TYPE: 43, ATT_TYPE_LABEL: 'น้ำตก' }),
        rawRecord({ ATT_TYPE: 44, ATT_TYPE_LABEL: 'ภูเขา' }),
        rawRecord({ ATT_TYPE: 43, ATT_TYPE_LABEL: 'น้ำตก' }), // duplicate type
      ];
      const categories = buildCategories(records as never);
      const roots = categories.filter((c) => c.parentSlug === null);
      const children = categories.filter((c) => c.parentSlug !== null);
      expect(roots).toHaveLength(1);
      expect(children.map((c) => c.slug).sort()).toEqual(['tat-type-43', 'tat-type-44']);
    });
  });

  describe('load() against a mocked CKAN API', () => {
    beforeAll(() => {
      vi.stubGlobal('fetch', vi.fn((input: string | URL) => fetchMockFor(String(input))));
    });
    afterAll(() => {
      vi.unstubAllGlobals();
    });

    it('resolves the JSON resource, normalizes records, and degrades gracefully on bad fields', async () => {
      const provider = createTatCatalogProvider({
        resolveProvinceSlug: (name) => (name === 'อุทัยธานี' ? 'uthai-thani' : null),
      });
      const result = await provider.load();
      if (result.kind !== 'places') throw new Error('expected places result');

      // TEST002 has no name → dropped; three records remain.
      expect(result.places).toHaveLength(3);
      expect(result.places[0].id).toBe('tat-open-catalog:TEST001');
      expect(result.places[0].slug).toBe('test-place');
      expect(result.places[0].provinceSlug).toBe('uthai-thani');
      expect(result.places[0].descriptionTh).toBe('คำอธิบาย');
      // Numeric fee (TEST003) is stringified, not a crash.
      const numericFee = result.places.find((p) => p.id.endsWith('TEST003'));
      expect(numericFee?.admissionRaw).toBe('0');
      // Duplicate English name (TEST004) gets a unique slug.
      const duplicate = result.places.find((p) => p.id.endsWith('TEST004'));
      expect(duplicate?.slug).not.toBe('test-place');
      expect(duplicate?.slug.startsWith('test-place')).toBe(true);
    });

    it('marks unmatched provinces as null and counts them', async () => {
      const provider = createTatCatalogProvider({ resolveProvinceSlug: () => null });
      const result = await provider.load();
      if (result.kind !== 'places') throw new Error('expected places result');
      expect(result.places.every((p) => p.provinceSlug === null)).toBe(true);
      expect(result.unmatchedProvince).toBeGreaterThan(0);
    });
  });

  describe('provider failure handling', () => {
    it('throws a descriptive error when the dataset has no JSON resource', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn(() =>
          Promise.resolve(
            new Response(
              JSON.stringify({
                success: true,
                result: { name: 'tourist-attraction', resources: [{ id: 'r1', format: 'CSV', url: 'https://x/y.csv' }] },
              }),
              { status: 200 },
            ),
          ),
        ),
      );
      try {
        const provider = createTatCatalogProvider({});
        await expect(provider.load()).rejects.toThrow(/no JSON resource/);
      } finally {
        vi.unstubAllGlobals();
      }
    });
  });
});
