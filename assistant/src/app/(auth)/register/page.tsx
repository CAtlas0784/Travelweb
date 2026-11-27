'use client';

/**
 * Registration page. After signUp, Supabase decides whether a session is
 * returned immediately (email confirmation disabled) or the user must
 * confirm via email — both paths are handled explicitly.
 */

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertTriangle, CheckCircle2, Info, Loader2, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/primitives';
import { getSupabaseBrowserClient, isSupabaseBrowserConfigured } from '@/lib/supabase/client';

function passwordIssues(password: string): string[] {
  const issues: string[] = [];
  if (password.length < 8) issues.push('at least 8 characters');
  if (!/[a-zA-Z]/.test(password)) issues.push('one letter');
  if (!/[0-9]/.test(password)) issues.push('one number');
  return issues;
}

export default function RegisterPage() {
  const router = useRouter();
  const configured = isSupabaseBrowserConfigured();

  const [displayName, setDisplayName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [confirm, setConfirm] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [awaitingConfirmation, setAwaitingConfirmation] = React.useState<string | null>(null);

  const issues = password.length > 0 ? passwordIssues(password) : [];

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (issues.length > 0) {
      setError(`Password needs ${issues.join(', ')}.`);
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError('Authentication is not configured. See the setup checklist below.');
      return;
    }

    setSubmitting(true);
    const { data, error: authError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { display_name: displayName.trim() || email.split('@')[0] },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    setSubmitting(false);

    if (authError) {
      setError(authError.message);
      return;
    }

    if (data.session) {
      router.push('/');
      router.refresh();
      return;
    }

    // No session: email confirmation is required by the Supabase project.
    setAwaitingConfirmation(email.trim());
  }

  if (awaitingConfirmation) {
    return (
      <Card className="p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="h-6 w-6 text-success" />
          <h1 className="text-xl font-semibold">Confirm your email</h1>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-fg-muted">
          We sent a confirmation link to <span className="text-fg">{awaitingConfirmation}</span>.
          Open it in this browser to finish creating your account.
        </p>
        <p className="mt-3 text-xs text-fg-subtle">
          Development tip: to skip email confirmation while testing, disable “Confirm email” in
          Supabase → Authentication → Providers → Email (see docs/deployment.md).
        </p>
        <Button variant="outline" className="mt-6 w-full" asChild>
          <Link href="/login">Back to sign in</Link>
        </Button>
      </Card>
    );
  }

  return (
    <Card className="p-6 sm:p-8">
      <h1 className="text-xl font-semibold">Create account</h1>
      <p className="mt-1 text-sm text-fg-muted">One minute to set up, unlimited conversations.</p>

      {!configured && (
        <div className="mt-4 rounded-md border border-warning/30 bg-warning-soft p-3 text-sm text-warning">
          Supabase environment variables are missing, so registration is unavailable. Set{' '}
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

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="displayName">Display name</Label>
          <Input
            id="displayName"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Ada"
            maxLength={60}
            disabled={!configured}
          />
        </div>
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
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters, 1 letter, 1 number"
            disabled={!configured}
          />
          {issues.length > 0 && (
            <p className="flex items-center gap-1.5 text-xs text-warning">
              <Info className="h-3.5 w-3.5" /> Needs {issues.join(', ')}.
            </p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="confirm">Confirm password</Label>
          <Input
            id="confirm"
            type="password"
            autoComplete="new-password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Repeat password"
            disabled={!configured}
          />
        </div>
        <Button type="submit" className="w-full" disabled={submitting || !configured}>
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
          {submitting ? 'Creating account…' : 'Create account'}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-fg-muted">
        Already have an account?{' '}
        <Link href="/login" className="text-accent hover:underline">
          Sign in
        </Link>
      </p>
    </Card>
  );
}
