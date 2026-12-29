import type { MetadataRoute } from 'next';
import { getAllPlaces, getProvinceList } from '@/lib/data-sources/store';
import { SITE_URL, STATIC_SITE } from '@/lib/site';

export const dynamic = 'force-static'; // needed by the GitHub Pages build

/** Main pages, every province, and the places worth landing on (photo + text). */
export default function sitemap(): MetadataRoute.Sitemap {
  const url = (path: string) => `${SITE_URL}${path}${STATIC_SITE && path !== '/' ? '/' : ''}`;
  const rich = getAllPlaces().filter(
    (p) => p.images.length > 0 && (p.wikipedia?.extract ?? p.descriptionTh ?? '').length >= 120,
  );
  return [
    { url: url('/'), changeFrequency: 'daily', priority: 1 },
    { url: url('/plan'), priority: 0.9 },
    { url: url('/events'), changeFrequency: 'daily', priority: 0.9 },
    { url: url('/events/markets'), changeFrequency: 'daily', priority: 0.8 },
    { url: url('/stays'), priority: 0.7 },
    { url: url('/recommend'), priority: 0.6 },
    { url: url('/explore'), priority: 0.6 },
    ...getProvinceList().map((p) => ({ url: url(`/provinces/${p.slug}`), changeFrequency: 'weekly' as const, priority: 0.8 })),
    ...rich.map((p) => ({ url: url(`/places/${p.slug}`), priority: 0.5 })),
  ];
}
