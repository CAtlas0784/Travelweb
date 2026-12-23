/**
 * GET /api/health — operational status (no auth, no secrets).
 * Reports snapshot readiness: whether the dataset was built and when.
 */

import { getMinistryStatus, refreshEvents } from '@/lib/data-sources/events-store';
import { getSnapshotMeta, hasPlacesData } from '@/lib/data-sources/store';

const APP_VERSION = '3.0.0';

/** Read the clock per request; the Ministry call may take a while. */
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(): Promise<Response> {
  await refreshEvents(26_000);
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
      ministryCalendar: getMinistryStatus(),
    },
    { status: healthy ? 200 : 503 },
  );
}
