/**
 * GET /api/provinces — all provinces with region + place counts.
 * GET /api/provinces?slug=chiang-mai — single province with districts.
 */

import { getProvinceBySlug, getRegionsWithProvinces } from '@/lib/data-sources/store';
import { AppError, errorResponse } from '@/lib/errors';
import { parseJsonBody, slugParamSchema } from '@/lib/validation/schemas';

export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const slug = url.searchParams.get('slug');

    if (slug) {
      const parsedSlug = parseJsonBody(slugParamSchema, slug);
      const province = getProvinceBySlug(parsedSlug);
      if (!province) throw new AppError('not_found', 'Province not found.');
      return Response.json(province);
    }

    const regions = getRegionsWithProvinces();
    return Response.json(
      { provinces: regions.flatMap((r) => r.provinces) },
      { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
