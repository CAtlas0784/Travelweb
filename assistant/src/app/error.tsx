'use client';

/**
 * Global error boundary: logs the failure server-side via console and
 * offers recovery. Never shows stack traces to users.
 */

import * as React from 'react';
import Link from 'next/link';
import { TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/primitives';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error('[app] render error', error);
  }, [error]);

  return (
    <main className="hero-glow flex flex-1 items-center justify-center px-6 py-20">
      <Card className="max-w-md p-10 text-center">
        <TriangleAlert className="mx-auto h-10 w-10 text-danger" />
        <h1 className="mt-4 text-2xl font-semibold">Something went wrong</h1>
        <p className="mt-2 text-sm text-fg-muted">
          The page failed to render. This has been logged. You can retry or go back to the
          homepage.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button onClick={reset}>Try again</Button>
          <Button variant="outline" asChild>
            <Link href="/">Homepage</Link>
          </Button>
        </div>
      </Card>
    </main>
  );
}
