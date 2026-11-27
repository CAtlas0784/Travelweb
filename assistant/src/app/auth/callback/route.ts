/**
 * GET /auth/callback — email confirmation / recovery link landing point.
 * Exchanges the one-time code for a session cookie, then redirects.
 */

import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';


export async function GET(request: NextRequest): Promise<NextResponse> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const origin = request.nextUrl.origin;

  if (!url || !anonKey) {
    return NextResponse.redirect(`${origin}/login?error=setup`);
  }

  const code = request.nextUrl.searchParams.get('code');
  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=invalid_link`);
  }

  const next = request.nextUrl.searchParams.get('next') ?? '/';
  const safeNext = next.startsWith('/') ? next : '/';

  const response = NextResponse.redirect(`${origin}${safeNext}`);

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(`${origin}/login?error=expired_link`);
  }
  return response;
}
