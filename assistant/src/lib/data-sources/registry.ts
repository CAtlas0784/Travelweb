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
    slug: 'mculture-calendar',
    name: 'Ministry of Culture — Cultural Calendar',
    homepageUrl: 'https://calendar.m-culture.go.th',
    docsUrl: 'https://calendar.m-culture.go.th/event_api',
    license: 'Public API; no licence stated',
    attribution: 'Event dates from the Cultural Calendar, Ministry of Culture, Thailand.',
    datasetUrl: null,
    updateFrequency: 'four times a day',
    status: 'active',
    notes:
      'Public API without a key. When it does not answer, the last list stays.',
  },
  {
    slug: 'province-pr-offices',
    name: 'Provincial Public Relations Offices',
    homepageUrl: 'https://www.prd.go.th',
    docsUrl: 'https://uthaithani.prd.go.th/th/content/category/index/id/9',
    license: 'No licence stated; facts only',
    attribution: 'Event names, dates and venues from provincial public relations offices; each event links to its post.',
    datasetUrl: null,
    updateFrequency: 'four times a day',
    status: 'active',
    notes:
      'Headlines of 76 office websites. Only headlines that name an event and give its dates are used.',
  },
  {
    slug: 'tat-thailand-festival',
    name: 'Thailand Festival (TAT)',
    homepageUrl: 'https://www.thailandfestival.org',
    docsUrl: 'https://www.thailandfestival.org/events',
    license: 'No licence stated; facts only',
    attribution: 'Event names, dates and venues from Thailand Festival, Tourism Authority of Thailand; each event links to its page.',
    datasetUrl: null,
    updateFrequency: 'four times a day',
    status: 'active',
    notes:
      'The calendar kept by the Tourism Authority, all provinces. Posters and descriptions are not copied.',
  },
  {
    slug: 'all-thai-event',
    name: 'All Thai Event',
    homepageUrl: 'https://allthaievent.com',
    docsUrl: 'https://allthaievent.com/sitemap.xml',
    license: 'No licence stated; facts only',
    attribution: 'Event names, dates and venues from All Thai Event; each event links to its page.',
    datasetUrl: null,
    updateFrequency: 'four times a day',
    status: 'active',
    notes:
      'Reads the schema.org data on public event pages. Descriptions and posters are not copied.',
  },
  {
    slug: 'eventpop',
    name: 'Eventpop',
    homepageUrl: 'https://www.eventpop.me',
    docsUrl: 'https://www.eventpop.me/robots.txt',
    license: 'No licence stated; facts only',
    attribution: 'Event names, dates, venues and lowest prices from Eventpop; each event links to its page.',
    datasetUrl: null,
    updateFrequency: 'four times a day',
    status: 'active',
    notes:
      'Public search endpoint. Courses and online events are left out; coverage is not complete.',
  },
  {
    slug: 'openstreetmap-markets',
    name: 'OpenStreetMap — markets',
    homepageUrl: 'https://www.openstreetmap.org',
    docsUrl: 'https://www.openstreetmap.org/copyright',
    license: 'ODbL 1.0',
    attribution: '© OpenStreetMap contributors, Open Database License.',
    datasetUrl: null,
    updateFrequency: 'four times a day',
    status: 'active',
    notes:
      'Named markets with opening hours, used for the walking street and market list.',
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
