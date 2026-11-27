/**
 * Data-source registry definitions.
 *
 * These rows are upserted into `data_sources` before any sync so the
 * platform always displays honest attribution. License strings were taken
 * from the actual catalog pages on 2026-11-27 (see
 * docs/PROJECT_DIRECTION_AUDIT.md §6 for verification evidence).
 *
 * status='paused' entries are documented-but-not-yet-integrated sources:
 * they exist so the UI can describe the roadmap truthfully.
 */

export interface DataSourceDefinition {
  slug: string;
  name: string;
  homepage_url: string;
  docs_url: string | null;
  license: string;
  attribution: string;
  requires_key: boolean;
  update_frequency: string;
  status: 'active' | 'paused' | 'retired';
  notes: string;
}

export const DATA_SOURCE_REGISTRY: DataSourceDefinition[] = [
  {
    slug: 'thai-geography-dataset',
    name: 'Thailand Geography JSON',
    homepage_url: 'https://github.com/thailand-geography-data/thailand-geography-json',
    docs_url: 'https://github.com/thailand-geography-data/thailand-geography-json#readme',
    license: 'MIT',
    attribution:
      'Administrative hierarchy (regions, provinces, districts, subdistricts) from thailand-geography-data/thailand-geography-json, MIT License.',
    requires_key: false,
    update_frequency: 'irregular',
    status: 'active',
    notes:
      'Open-source dataset: 6 regions, 77 provinces, 928 districts, 7,436 subdistricts with standard codes. Seeded via sync runner, not hand-written.',
  },
  {
    slug: 'tat-open-catalog',
    name: 'TAT Open Data Catalog — Tourist Attractions',
    homepage_url: 'https://datacatalog.tat.or.th',
    docs_url: 'https://datacatalog.tat.or.th/dataset/tourist-attraction',
    license: 'Open Data Common',
    attribution:
      'Tourism Authority of Thailand (TAT) Open Data Catalog, dataset "tourist-attraction" (Open Data Commons license).',
    requires_key: false,
    update_frequency: 'yearly',
    status: 'active',
    notes:
      'Verified live 2026-11-27 via CKAN package_show; 8,634 attraction records covering all 77 provinces. Resource URL resolved dynamically at sync time.',
  },
  {
    slug: 'tat-data-api',
    name: 'TAT Data API (tatdataapi.io)',
    homepage_url: 'https://tatdataapi.io',
    docs_url: 'https://www.tourismthailand.org/developer',
    license: 'TAT API terms of service',
    attribution: 'Tourism Authority of Thailand Data API.',
    requires_key: true,
    update_frequency: 'near real-time',
    status: 'paused',
    notes:
      'Documented future integration. Requires developer registration at tourismthailand.org/developer; adapter interface is ready but no key is configured, so no data is imported from it yet.',
  },
  {
    slug: 'odt-open-data',
    name: 'Open Government Data of Thailand (data.go.th)',
    homepage_url: 'https://data.go.th',
    docs_url: 'https://data.go.th/api/3/action/package_search?q=tourism',
    license: 'Open Data Common (per-dataset)',
    attribution: 'Open Government Data of Thailand (DGA), per-dataset attribution.',
    requires_key: false,
    update_frequency: 'varies by dataset',
    status: 'paused',
    notes:
      'Verified reachable 2026-11-27 (651 tourism datasets, mostly provincial offices). Planned enrichment provider; heterogeneous schemas require per-dataset normalizers.',
  },
];
