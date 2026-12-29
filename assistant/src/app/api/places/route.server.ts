/**
 * GET /api/places — public place listing backed by the committed snapshot.
 * Supports search, category/province/region filters, sorting, pagination.
 */

import { listPlaces, type SortOption } from '@/lib/data-sources/store';
import { AppError, errorResponse } from '@/lib/errors';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { parseSearchParams, placeListQuerySchema } from '@/lib/validation/schemas';

export async function GET(request: Request): Promise<Response> {
  try {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
    const limited = checkRateLimit(`places:${ip}`, 120, 60_000);
    if (!limited.allowed) {
      throw new AppError('rate_limited', 'Too many requests. Please slow down.');
    }

    const url = new URL(request.url);
    const query = parseSearchParams(placeListQuerySchema, url.searchParams);

    const result = listPlaces({
      search: query.search,
      provinceSlug: query.province,
      regionSlug: query.region,
      categorySlug: query.category,
      sort: query.sort as SortOption,
      page: query.page,
      pageSize: query.pageSize,
    });

    return Response.json(result, {
      headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600' },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
