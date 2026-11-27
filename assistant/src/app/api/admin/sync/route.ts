/**
 * POST /api/admin/sync — trigger a data-source sync (admin only).
 * GET  /api/admin/sync — recent sync jobs (admin only).
 *
 * The runner uses the service-role client (privileged by necessity — see
 * sync-runner.ts). Access is guarded by the session user's is_admin flag;
 * there is no client-side bypass.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { requireUser } from '@/lib/auth/session';
import { AppError, errorResponse } from '@/lib/errors';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { createSupabaseServiceClient } from '@/lib/supabase/server';
import { runSync } from '@/lib/data-sources/sync-runner';

export const SYNC_SOURCE_SCHEMA = z.enum(['thai-geography-dataset', 'tat-open-catalog']);

async function requireAdmin(): Promise<{ supabase: SupabaseClient; userId: string }> {
  const { user, supabase } = await requireUser();

  const { data: profile } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .maybeSingle();

  if (!profile?.is_admin) {
    throw new AppError('admin_required', 'This action requires content-administrator access.');
  }
  return { supabase, userId: user.id };
}

export async function POST(request: Request): Promise<Response> {
  try {
    const { userId } = await requireAdmin();

    const limited = checkRateLimit(`sync:${userId}`, 5, 10 * 60_000);
    if (!limited.allowed) {
      throw new AppError('rate_limited', 'Sync jobs can be started at most five times per ten minutes.');
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new AppError('validation', 'Request body must be valid JSON.');
    }
    const parsed = SYNC_SOURCE_SCHEMA.safeParse(body);
    if (!parsed.success) {
      throw new AppError('validation', `source must be one of: ${SYNC_SOURCE_SCHEMA.options.join(', ')}`);
    }

    const service = createSupabaseServiceClient();
    if (!service) {
      throw new AppError(
        'setup_required',
        'SUPABASE_SERVICE_ROLE_KEY is required to run sync jobs (the runner writes through RLS-protected tables).',
      );
    }

    // Long-running import: respond after completion (dev-scale dataset).
    const result = await runSync(service, parsed.data, {
      jobType: 'full',
      triggeredBy: userId,
    });

    return Response.json(result, { status: result.status === 'failed' ? 502 : 200 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function GET(): Promise<Response> {
  try {
    const { supabase } = await requireAdmin();
    const { data: jobs, error } = await supabase
      .from('sync_jobs')
      .select('id, source_id, job_type, status, stats, error, started_at, finished_at, created_at, data_sources (slug, name)')
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) throw new AppError('internal', `Could not load sync jobs: ${error.message}`);
    return Response.json({ jobs: jobs ?? [] });
  } catch (error) {
    return errorResponse(error);
  }
}
