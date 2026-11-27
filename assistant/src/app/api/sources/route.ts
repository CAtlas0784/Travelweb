/**
 * GET /api/sources — the data-source registry: who provides the content,
 * under which license, with which limitations. Public transparency.
 */

import { getAllSources, getSnapshotMeta } from '@/lib/data-sources/store';
import { errorResponse } from '@/lib/errors';

export async function GET(): Promise<Response> {
  try {
    const meta = getSnapshotMeta();
    return Response.json(
      {
        snapshot: meta,
        sources: getAllSources(),
      },
      { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
