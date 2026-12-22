/**
 * Data-source registry: verified sources with license + attribution.
 *
 * License/attribution strings come from the actual catalog pages verified
 * on 2026-11-27 (evidence: docs/PROJECT_DIRECTION_AUDIT.md §6).
 * status='paused' entries are documented future integrations — they appear
 * on the About page for transparency but contribute no data.
 */

import type { SourceInfo } from './types';

export const DATA_SOURCE_REGISTRY: SourceInfo[] = [
  {
    slug: 'thai-geography-dataset',
    name: 'Thailand Geography JSON',
    homepageUrl: 'https://github.com/thailand-geography-data/thailand-geography-json',
    docsUrl: 'https://github.com/thailand-geography-data/thailand-geography-json#readme',
    license: 'MIT',
    attribution:
      'Administrative hierarchy (regions, provinces, districts) from thailand-geography-data/thailand-geography-json, MIT License.',
    datasetUrl: null,
    updateFrequency: 'irregular',
    status: 'active',
    notes:
      'Open-source dataset: 6 regions, 77 provinces, 928 districts with standard codes. Refreshed via npm run data:refresh.',
  },
  {
    slug: 'tat-open-catalog',
    name: 'TAT Open Data Catalog — Tourist Attractions',
    homepageUrl: 'https://datacatalog.tat.or.th',
    docsUrl: 'https://datacatalog.tat.or.th/dataset/tourist-attraction',
    license: 'Open Data Common',
    attribution:
      'Tourism Authority of Thailand (TAT) Open Data Catalog, dataset "tourist-attraction" (Open Data Commons license).',
    datasetUrl: 'https://datacatalog.tat.or.th/dataset/tourist-attraction',
    updateFrequency: 'yearly',
    status: 'active',
    notes:
      'Verified live 2026-11-27 via CKAN package_show; 8,634 attraction records covering all 77 provinces. Fetched at dataset-build time and served from the committed snapshot.',
  },
  {
    slug: 'tat-accommodation',
    name: 'TAT Open Data Catalog — Accommodation',
    homepageUrl: 'https://datacatalog.tat.or.th',
    docsUrl: 'https://datacatalog.tat.or.th/dataset/accommodation',
    license: 'Open Data Common',
    attribution: 'Tourism Authority of Thailand (TAT) Open Data Catalog, dataset "accommodation" (Open Data Common).',
    datasetUrl: 'https://datacatalog.tat.or.th/dataset/accommodation',
    updateFrequency: 'irregular (last: June 2026)',
    status: 'active',
    notes:
      'Open properties updated since 2024 with a price range. Prices are what each property reported to TAT, not live rates.',
  },
  {
    slug: 'tat-activities',
    name: 'TAT Open Data Catalog — Tourism Activities, plus linked news pages',
    homepageUrl: 'https://datacatalog.tat.or.th',
    docsUrl: 'https://datacatalog.tat.or.th/dataset/tourismactivity',
    license: 'Open Data Common',
    attribution: 'Tourism Authority of Thailand (TAT) Open Data Catalog, dataset "tourismactivity" (Open Data Common).',
    datasetUrl: 'https://datacatalog.tat.or.th/dataset/tourismactivity',
    updateFrequency: 'irregular (last: June 2026)',
    status: 'active',
    notes:
      'Yearly events come from this history. Dates of upcoming events were mostly read by hand from the page linked on each event card.',
  },
  {
    slug: 'wikimedia-commons',
    name: 'Wikimedia Commons — place photographs',
    homepageUrl: 'https://commons.wikimedia.org',
    docsUrl: 'https://commons.wikimedia.org/w/api.php',
    license: 'CC BY-SA / CC BY / PD (per file)',
    attribution:
      'Place photographs via Wikimedia Commons — each image credits its author and license on the place page.',
    datasetUrl: null,
    updateFrequency: 'continuous',
    status: 'active',
    notes:
      'Fetched at dataset-build time by exact-title search against each place name; the per-file license travels in the image credit. Places without a relevant file stay imageless.',
  },
  {
    slug: 'tat-data-api',
    name: 'TAT Data API (tatdataapi.io)',
    homepageUrl: 'https://tatdataapi.io',
    docsUrl: 'https://www.tourismthailand.org/developer',
    license: 'TAT API terms of service',
    attribution: 'Tourism Authority of Thailand Data API.',
    datasetUrl: null,
    updateFrequency: 'near real-time',
    status: 'paused',
    notes:
      'Documented future integration. Requires developer registration; no key configured, so no data is used from it yet.',
  },
  {
    slug: 'odt-open-data',
    name: 'Open Government Data of Thailand (data.go.th)',
    homepageUrl: 'https://data.go.th',
    docsUrl: 'https://data.go.th/api/3/action/package_search?q=tourism',
    license: 'Open Data Common (per-dataset)',
    attribution: 'Open Government Data of Thailand (DGA), per-dataset attribution.',
    datasetUrl: null,
    updateFrequency: 'varies by dataset',
    status: 'paused',
    notes:
      'Verified reachable 2026-11-27 (651 tourism datasets, mostly provincial offices). Planned enrichment provider; heterogeneous schemas require per-dataset normalizers.',
  },
];

export function getSources(): SourceInfo[] {
  return DATA_SOURCE_REGISTRY;
}
