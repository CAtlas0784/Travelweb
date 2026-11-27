/**
 * GET /api/health — operational status (no auth, no secrets).
 * Reports snapshot readiness: whether the dataset was built and when.
 */

import { getSnapshotMeta, hasPlacesData } from '@/lib/data-sources/store';

const APP_VERSION = '3.0.0';

export async function GET(): Promise<Response> {
  let database: 'ok' | 'empty' | 'error' = 'ok';
  let snapshot: ReturnType<typeof getSnapshotMeta> | null = null;
  try {
    snapshot = getSnapshotMeta();
    database = hasPlacesData() ? 'ok' : 'empty';
  } catch {
    database = 'error';
  }

  const healthy = database === 'ok';

  return Response.json(
    {
      status: healthy ? 'ok' : 'degraded',
      version: APP_VERSION,
      time: new Date().toISOString(),
      dataSnapshot: database,
      snapshot,
    },
    { status: healthy ? 200 : 503 },
  );
}
