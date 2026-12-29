/**
 * GET /api/places/:slug — public place detail with geo context, category
 * records, and full source attribution.
 */

import { getPlaceBySlug } from '@/lib/data-sources/store';
import { AppError, errorResponse } from '@/lib/errors';
import { parseJsonBody, slugParamSchema } from '@/lib/validation/schemas';

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
): Promise<Response> {
  try {
    const { slug } = await context.params;
    const parsedSlug = parseJsonBody(slugParamSchema, slug);

    const detail = getPlaceBySlug(parsedSlug);
    if (!detail) {
      throw new AppError('not_found', 'Place not found.');
    }

    return Response.json(detail, {
      headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600' },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
