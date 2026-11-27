import Link from 'next/link';
import { Compass } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/primitives';

export default function NotFound() {
  return (
    <main className="hero-glow flex flex-1 items-center justify-center px-6 py-20">
      <Card className="max-w-md p-10 text-center">
        <Compass className="mx-auto h-10 w-10 text-accent" />
        <h1 className="mt-4 text-2xl font-semibold">Page not found</h1>
        <p className="mt-2 text-sm text-fg-muted">
          This page or place does not exist — it may have been renamed, archived, or removed by a
          content review.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button asChild>
            <Link href="/">Homepage</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/explore">Explore places</Link>
          </Button>
        </div>
      </Card>
    </main>
  );
}
