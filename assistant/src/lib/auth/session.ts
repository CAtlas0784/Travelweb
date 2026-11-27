/**
 * Server-side auth helpers used by every protected route handler.
 */

import type { User } from '@supabase/supabase-js';
import { AppError } from '@/lib/errors';
import { isSupabaseConfigured } from '@/config/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export interface AuthContext {
  user: User;
  supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>;
}

/**
 * Resolves the current session user for a route handler.
 * Throws AppError('setup_required') when Supabase is not configured and
 * AppError('unauthorized') when there is no valid session.
 */
export async function requireUser(): Promise<AuthContext> {
  if (!isSupabaseConfigured()) {
    throw new AppError(
      'setup_required',
      'Supabase is not configured on this server. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (see .env.example and docs/deployment.md).',
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw new AppError('setup_required', 'Supabase client could not be created.');
  }

  // getUser() validates the JWT server-side; never trust getSession() in
  // route handlers because cookie content alone is not proof of identity.
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new AppError('unauthorized', 'Sign in to continue.');
  }

  return { user, supabase };
}
