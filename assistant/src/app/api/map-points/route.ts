/**
 * GET /api/map-points — every place with coordinates, most complete first, in a
 * compact shape for the homepage map (photo pins first, plain dots after).
 */

import { getMapPoints } from '@/lib/data-sources/store';
import { errorResponse } from '@/lib/errors';

export async function GET(): Promise<Response> {
  try {
    return Response.json(
      { points: getMapPoints() },
      { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
