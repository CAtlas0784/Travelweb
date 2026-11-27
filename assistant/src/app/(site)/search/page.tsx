import type { Metadata } from 'next';
import { Search } from 'lucide-react';
import { getProvinceBySlug, listPlaces } from '@/lib/data-sources/store';
import { PlaceCard } from '@/components/places/place-card';
import { Card } from '@/components/ui/primitives';
import { slugParamSchema } from '@/lib/validation/schemas';

export const metadata: Metadata = {
  title: 'Search',
  description: 'Search verified places across Thailand by keyword.',
};

interface SearchPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const rawQuery = Array.isArray(params.q) ? params.q[0] : params.q;

  let results: ReturnType<typeof listPlaces> | null = null;
  let error: string | null = null;
  if (rawQuery && rawQuery.trim().length > 0) {
    try {
      const query = slugParamSchema.parse(rawQuery);
      results = listPlaces({ search: query, pageSize: 24 });
    } catch {
      error = 'Search term must be 1-120 characters.';
    }
  }
  const provinceNames = new Map<string, string>();
  try {
    // Cheap name resolution for cards on the first result page.
    for (const place of results?.places ?? []) {
      if (place.provinceSlug && !provinceNames.has(place.provinceSlug)) {
        const province = getProvinceBySlug(place.provinceSlug);
        if (province) provinceNames.set(place.provinceSlug, province.province.nameTh);
      }
    }
  } catch {
    // Name resolution is cosmetic; ignore failures.
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="flex items-center gap-2 text-2xl font-semibold">
        <Search className="h-6 w-6 text-accent" /> Search
      </h1>
      <p className="mt-1 text-sm text-fg-muted">
        Keyword search across place names (Thai and English) from all active sources.
      </p>

      <form action="/search" method="get" className="mt-6 flex max-w-xl gap-2">
        <input
          name="q"
          defaultValue={rawQuery ?? ''}
          placeholder="e.g. น้ำตก, waterfall, ตลาด"
          aria-label="Search term"
          className="h-10 w-full rounded-md border border-border bg-surface-2 px-3 text-sm text-fg placeholder:text-fg-subtle focus:outline-none focus:ring-1 focus:ring-accent"
        />
        <button
          type="submit"
          className="h-10 shrink-0 rounded-md bg-accent px-4 text-sm font-medium text-background shadow-[0_0_16px_rgba(34,211,238,0.25)]"
        >
          Search
        </button>
      </form>

      {error && (
        <Card className="mt-6 border-danger/40 bg-danger-soft p-4 text-sm text-danger">{error}</Card>
      )}

      {rawQuery && results ? (
        results.places.length > 0 ? (
          <>
            <p className="mt-6 text-sm text-fg-muted">
              {results.total.toLocaleString('en-US')} results for{' '}
              <span className="text-fg">&ldquo;{rawQuery}&rdquo;</span>
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {results.places.map((place) => (
                <PlaceCard
                  key={place.id}
                  place={place}
                  provinceName={place.provinceSlug ? (provinceNames.get(place.provinceSlug) ?? null) : null}
                />
              ))}
            </div>
          </>
        ) : (
          <Card className="mt-6 p-12 text-center">
            <p className="font-medium">No places match &ldquo;{rawQuery}&rdquo;.</p>
            <p className="mt-2 text-sm text-fg-muted">
              Search covers names from the dataset. Filters and categories live in{' '}
              <span className="text-accent">Explore</span>.
            </p>
          </Card>
        )
      ) : (
        !error && (
          <Card className="mt-6 p-10 text-center text-sm text-fg-muted">
            Type a keyword above to search the verified dataset.
          </Card>
        )
      )}
    </div>
  );
}
