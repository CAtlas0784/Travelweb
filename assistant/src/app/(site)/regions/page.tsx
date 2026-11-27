import type { Metadata } from 'next';
import Link from 'next/link';
import { getRegionsWithProvinces } from '@/lib/data-sources/store';
import { Card, Badge } from '@/components/ui/primitives';

export const metadata: Metadata = {
  title: 'Regions & provinces',
  description: 'Browse Thailand by region and province — all 77 provinces, structured for discovery.',
};

export default async function RegionsPage() {
  let regions: ReturnType<typeof getRegionsWithProvinces> = [];
  let error: string | null = null;
  try {
    regions = getRegionsWithProvinces();
  } catch (e) {
    error = e instanceof Error ? e.message : 'Could not load regions.';
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-semibold">Regions & provinces</h1>
      <p className="mt-1 text-sm text-fg-muted">
        Thailand&apos;s administrative hierarchy from a verified open dataset — the same structure
        powers filters, URLs, and the map.
      </p>

      {error && (
        <Card className="mt-6 border-warning/40 bg-warning-soft p-4 text-sm text-warning">{error}</Card>
      )}

      <div className="mt-8 space-y-8">
        {regions.map((region) => (
          <section key={region.slug}>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-lg font-semibold">{region.nameTh}</h2>
              <span className="text-sm text-fg-muted">{region.nameEn}</span>
              <Badge>{region.provinces.length} provinces</Badge>
              {region.placeCount > 0 && (
                <Badge variant="accent">{region.placeCount.toLocaleString('en-US')} places</Badge>
              )}
              <Link
                href={`/explore?region=${region.slug}`}
                className="text-sm text-accent hover:underline"
              >
                Explore region
              </Link>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {region.provinces.map((province) => (
                <Link
                  key={province.slug}
                  href={`/provinces/${province.slug}`}
                  className="rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg-muted transition-colors hover:border-accent/50 hover:text-accent"
                >
                  {province.nameTh}
                  <span className="ml-1.5 text-xs text-fg-subtle">{province.nameEn}</span>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
