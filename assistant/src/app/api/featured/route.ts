/**
 * GET /api/featured — places with a real photo and a long description, one per
 * province, for the homepage discovery map. A deterministic quality filter,
 * not an editorial pick (see getFeaturedPlaces).
 */

import { getFeaturedPlaces, getProvinceList } from '@/lib/data-sources/store';
import { errorResponse } from '@/lib/errors';

export async function GET(): Promise<Response> {
  try {
    const provinces = new Map(getProvinceList().map((p) => [p.slug, p.nameTh]));
    const places = getFeaturedPlaces(60, 1).map((p) => {
      const text = (p.wikipedia?.extract ?? p.descriptionTh ?? p.descriptionEn ?? '').trim();
      return {
        id: p.id,
        slug: p.slug,
        nameTh: p.nameTh,
        latitude: p.latitude,
        longitude: p.longitude,
        imageUrl: p.images[0]?.url ?? null,
        provinceName: p.provinceSlug ? (provinces.get(p.provinceSlug) ?? null) : null,
        blurb: text.length > 130 ? `${text.slice(0, 130)}…` : text,
      };
    });
    return Response.json(
      { places },
      { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
