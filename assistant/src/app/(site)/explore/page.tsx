import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import {
  getCategoryTree,
  getRegionsWithProvinces,
  listPlaces,
  type SortOption,
} from '@/lib/data-sources/store';
import { PlaceCard } from '@/components/places/place-card';
import { ExploreFilters, type FilterOptions } from '@/components/places/explore-filters';
import { Card } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { parseSearchParams, placeListQuerySchema } from '@/lib/validation/schemas';

export const metadata: Metadata = {
  title: 'Explore places',
  description: 'Search and filter places across Thailand — attractions, food, stays, and activities.',
};

interface ExplorePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function loadFilterOptions(): FilterOptions {
  const categories = getCategoryTree();
  const regions = getRegionsWithProvinces();
  return {
    categories,
    regions: regions.map((r) => ({ slug: r.slug, nameTh: r.nameTh, nameEn: r.nameEn })),
    provinces: regions.flatMap((r) => r.provinces),
  };
}

function buildPageHref(params: Record<string, string | string[] | undefined>, page: number): string {
  const query = parseSearchParams(placeListQuerySchema, params);
  const usp = new URLSearchParams();
  if (query.search) usp.set('search', query.search);
  if (query.category) usp.set('category', query.category);
  if (query.province) usp.set('province', query.province);
  if (query.region) usp.set('region', query.region);
  if (query.sort !== 'relevance') usp.set('sort', query.sort);
  usp.set('page', String(page));
  return `/explore?${usp.toString()}`;
}

export default async function ExplorePage({ searchParams }: ExplorePageProps) {
  const params = await searchParams;
  let filters: FilterOptions | null = null;
  let listing: ReturnType<typeof listPlaces> | null = null;
  let setupError: string | null = null;

  try {
    const query = parseSearchParams(placeListQuerySchema, params);
    [filters, listing] = [
      loadFilterOptions(),
      listPlaces({
        search: query.search,
        provinceSlug: query.province,
        regionSlug: query.region,
        categorySlug: query.category,
        sort: query.sort as SortOption,
        page: query.page,
        pageSize: query.pageSize,
      }),
    ];
  } catch (error) {
    setupError = error instanceof Error ? error.message : 'Could not load places.';
  }

  const totalPages = listing ? Math.max(Math.ceil(listing.total / listing.pageSize), 1) : 1;
  const provinceNames = new Map(
    (filters?.provinces ?? []).map((p) => [p.slug, p.nameTh]),
  );

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="rise font-display text-2xl font-semibold">Explore Thailand</h1>
      <p className="mt-1 text-sm text-fg-muted">
        {listing && listing.total > 0
          ? `${listing.total.toLocaleString('en-US')} places from verified open-data sources.`
          : 'Search every province — results come from the verified dataset.'}
      </p>

      {setupError && (
        <Card className="mt-6 border-warning/40 bg-warning-soft p-4 text-sm text-warning">
          <p className="font-medium">Data unavailable</p>
          <p className="mt-1 text-fg-muted">{setupError}</p>
          <p className="mt-2 text-xs text-fg-subtle">
            Run `npm run data:refresh` to build the verified dataset snapshot (docs/deployment.md).
          </p>
        </Card>
      )}

      {filters && (
        <div className="rise rise-2 mt-6">
          <Suspense fallback={null}>
            <ExploreFilters options={filters} />
          </Suspense>
        </div>
      )}

      {listing && listing.places.length === 0 && !setupError ? (
        <Card className="mt-8 p-12 text-center">
          <p className="font-medium">No places match these filters yet.</p>
          <p className="mt-2 text-sm text-fg-muted">
            Try clearing the filters, or a different keyword.
          </p>
        </Card>
      ) : (
        listing && (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {listing.places.map((place) => (
              <PlaceCard
                key={place.id}
                place={place}
                provinceName={place.provinceSlug ? (provinceNames.get(place.provinceSlug) ?? null) : null}
              />
            ))}
          </div>
        )
      )}

      {listing && totalPages > 1 && (
        <nav className="mt-8 flex items-center justify-center gap-3" aria-label="Pagination">
          {listing.page > 1 && (
            <Button variant="outline" asChild>
              <Link href={buildPageHref(params, listing.page - 1)}>Previous</Link>
            </Button>
          )}
          <span className="text-sm text-fg-muted">
            Page {listing.page} of {totalPages}
          </span>
          {listing.hasMore && (
            <Button variant="outline" asChild>
              <Link href={buildPageHref(params, listing.page + 1)}>Next</Link>
            </Button>
          )}
        </nav>
      )}
    </div>
  );
}
