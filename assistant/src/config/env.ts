/**
 * Server-side environment access.
 *
 * Rules:
 * - Only NEXT_PUBLIC_* variables are ever imported into client components.
 * - Missing credentials never crash the app: the app reports a clear
 *   "not configured" state instead of pretending to work.
 * - Data-source credentials (e.g. a future TAT Data API key) live here too;
 *   they must never reach the browser.
 */

import { z } from 'zod';

const optionalString = z
  .string()
  .optional()
  .transform((v) => (v && v.trim().length > 0 ? v.trim() : undefined));

export interface SupabaseEnv {
  url: string;
  anonKey: string;
  serviceRoleKey?: string;
}

export function getSupabaseEnv(): SupabaseEnv | null {
  const url = optionalString.parse(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const anonKey = optionalString.parse(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  if (!url || !anonKey) return null;
  return {
    url,
    anonKey,
    serviceRoleKey: optionalString.parse(process.env.SUPABASE_SERVICE_ROLE_KEY),
  };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseEnv() !== null;
}

export interface SetupStatus {
  supabase: boolean;
}

/** Aggregate readiness report used by /api/health and setup screens. */
export function getSetupStatus(): SetupStatus {
  return { supabase: isSupabaseConfigured() };
}
