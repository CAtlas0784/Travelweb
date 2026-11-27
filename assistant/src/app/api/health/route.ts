/**
 * GET /api/health — operational status (no auth).
 * Reports configuration readiness; never exposes secrets.
 */

import { getSetupStatus } from '@/config/env';
import { createSupabaseServiceClient } from '@/lib/supabase/server';

const APP_VERSION = '2.0.0';

export async function GET(): Promise<Response> {
  const setup = getSetupStatus();

  let database: 'ok' | 'unconfigured' | 'error' = 'unconfigured';
  if (setup.supabase) {
    const service = createSupabaseServiceClient();
    if (service) {
      try {
        const { error } = await service.from('places').select('id').limit(1);
        database = error ? 'error' : 'ok';
      } catch {
        database = 'error';
      }
    }
  }

  const healthy = database !== 'error';

  return Response.json(
    {
      status: healthy ? 'ok' : 'degraded',
      version: APP_VERSION,
      time: new Date().toISOString(),
      database,
      supabaseConfigured: setup.supabase,
    },
    { status: healthy ? 200 : 503 },
  );
}
