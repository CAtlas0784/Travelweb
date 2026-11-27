/**
 * GET /api/categories — public category tree with place counts.
 */

import { getCategoryTree } from '@/lib/data-sources/store';
import { errorResponse } from '@/lib/errors';

export async function GET(): Promise<Response> {
  try {
    const categories = getCategoryTree();
    return Response.json(
      { categories },
      { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
