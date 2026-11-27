'use client';

/**
 * Sign-in page. Uses the browser Supabase client; server env vars never
 * reach this bundle. Handles every failure mode with explicit messaging.
 * The form is wrapped in <Suspense> because it reads search params.
 */

import * as React from 'react';
import { Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertTriangle, Info, Loader2, LogIn } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, Skeleton } from '@/components/ui/primitives';
import { getSupabaseBrowserClient, isSupabaseBrowserConfigured } from '@/lib/supabase/client';

const CALLBACK_ERRORS: Record<string, string> = {
  setup: 'The server is not configured for authentication yet.',
  invalid_link: 'That confirmation link was missing its code. Please request a new one.',
  expired_link: 'That confirmation link has expired. Please sign in or request a new one.',
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <Card className="p-6 sm:p-8">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="mt-6 h-10 w-full" />
          <Skeleton className="mt-3 h-10 w-full" />
          <Skeleton className="mt-6 h-9 w-full" />
        </Card>
      }
    >
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const configured = isSupabaseBrowserConfigured();

  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState<string | null>(
    searchParams.get('error') ? (CALLBACK_ERRORS[searchParams.get('error')!] ?? null) : null,
  );
  const [notice, setNotice] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError('Authentication is not configured. See the setup checklist below.');
      return;
    }

    setSubmitting(true);
    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setSubmitting(false);

    if (authError) {
      if (authError.message.includes('Email not confirmed')) {
        setNotice('Your email is not confirmed yet. Check your inbox for the confirmation link.');
      } else {
        setError(authError.message);
      }
      return;
    }

    if (data.session) {
      const next = searchParams.get('next');
      router.push(next && next.startsWith('/') ? next : '/');
      router.refresh();
    }
  }

  return (
    <Card className="p-6 sm:p-8">
      <h1 className="text-xl font-semibold">Sign in</h1>
      <p className="mt-1 text-sm text-fg-muted">Welcome back. Your conversations are waiting.</p>

      {!configured && (
        <div className="mt-4 rounded-md border border-warning/30 bg-warning-soft p-3 text-sm text-warning">
          Supabase environment variables are missing, so sign-in is unavailable. Set{' '}
          <code className="font-mono text-xs">NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
          <code className="font-mono text-xs">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in{' '}
          <code className="font-mono text-xs">.env.local</code>, then restart the dev server.
        </div>
      )}

      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-md border border-danger/30 bg-danger-soft p-3 text-sm text-danger">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="mt-4 flex items-start gap-2 rounded-md border border-accent/30 bg-accent-soft p-3 text-sm text-accent">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            disabled={!configured}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            disabled={!configured}
          />
        </div>
        <Button type="submit" className="w-full" disabled={submitting || !configured}>
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
          {submitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-fg-muted">
        No account yet?{' '}
        <Link href="/register" className="text-accent hover:underline">
          Create one
        </Link>
      </p>
    </Card>
  );
}
