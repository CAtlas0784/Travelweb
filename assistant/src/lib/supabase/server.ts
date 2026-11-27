/**
 * Server-side Supabase clients (@supabase/ssr cookie-based sessions).
 *
 * - createSupabaseServerClient(): user-scoped client bound to the request's
 *   cookies. RLS applies — this is the client used for ALL ordinary,
 *   user-facing database operations.
 * - createSupabaseServiceClient(): service-role client. Used ONLY where
 *   genuinely necessary (health check). Never import it into a module that
 *   also ships to the browser.
 */

import { createServerClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { getSupabaseEnv } from '@/config/env';

export async function createSupabaseServerClient(): Promise<SupabaseClient | null> {
  const env = getSupabaseEnv();
  if (!env) return null;

  const cookieStore = await cookies();

  return createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Called from a Server Component: safe to ignore because the
          // middleware refreshes sessions on navigation.
        }
      },
    },
  });
}

/** Service-role client for health/admin checks only. RLS is bypassed. */
export function createSupabaseServiceClient(): SupabaseClient | null {
  const env = getSupabaseEnv();
  if (!env?.serviceRoleKey) return null;
  return createServerClient(env.url, env.serviceRoleKey, {
    cookies: {
      getAll: () => [],
      setAll: () => {
        // Never set cookies from the service client.
      },
    },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
