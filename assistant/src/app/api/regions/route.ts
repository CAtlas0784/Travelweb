/**
 * GET /api/regions — public geo hierarchy: regions with provinces and
 * place counts.
 */

import { getRegionsWithProvinces } from '@/lib/data-sources/store';
import { errorResponse } from '@/lib/errors';

export async function GET(): Promise<Response> {
  try {
    const regions = getRegionsWithProvinces();
    return Response.json(
      { regions },
      { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
