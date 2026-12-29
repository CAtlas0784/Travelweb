/**
 * GET /api/search?q=… — combined keyword search across the snapshot
 * (place names). Mirrors /api/places?search= with a search-first contract.
 */

import { listPlaces, type SortOption } from '@/lib/data-sources/store';
import { AppError, errorResponse } from '@/lib/errors';
import { parseJsonBody, slugParamSchema } from '@/lib/validation/schemas';

export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const q = parseJsonBody(slugParamSchema, url.searchParams.get('q') ?? '');

    const result = listPlaces({
      search: q,
      sort: 'relevance' as SortOption,
      page: 1,
      pageSize: 24,
    });

    return Response.json({ query: q, ...result });
  } catch (error) {
    if (error instanceof AppError && error.code === 'validation') {
      throw new AppError('validation', 'Query parameter "q" is required (1-120 characters).');
    }
    return errorResponse(error);
  }
}
