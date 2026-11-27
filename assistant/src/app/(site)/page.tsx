import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Compass, Database, MapPin, ShieldCheck } from 'lucide-react';
import {
  getActiveSources,
  getCategoryTree,
  getPlatformCounts,
  getRegionsWithProvinces,
  listPlaces,
} from '@/lib/data-sources/store';
import { PlaceCard } from '@/components/places/place-card';
import { Card, Badge } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = {
  title: 'SiamAtlas — discover Thailand from verified data',
  description:
    'Attractions, food, stays, events, and guides across Thailand, aggregated from official open data with full attribution.',
};

function StatCard({ value, label, icon: Icon }: { value: number; label: string; icon: typeof MapPin }) {
  return (
    <Card className="flex items-center gap-3 p-4">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-accent/25 bg-accent-soft text-accent">
        <Icon className="h-4.5 w-4.5" />
      </span>
      <div>
        <p className="text-xl font-semibold leading-none">{value.toLocaleString('en-US')}</p>
        <p className="mt-1 text-xs text-fg-subtle">{label}</p>
      </div>
    </Card>
  );
}

export default async function HomePage() {
  let counts: ReturnType<typeof getPlatformCounts> | null = null;
  let featured: ReturnType<typeof listPlaces> | null = null;
  let recent: ReturnType<typeof listPlaces> | null = null;
  let categories: ReturnType<typeof getCategoryTree> = [];
  let regions: ReturnType<typeof getRegionsWithProvinces> = [];
  let sources: ReturnType<typeof getActiveSources> = [];
  let setupError: string | null = null;
  const provinceNames = new Map<string, string>();

  try {
    counts = getPlatformCounts();
    featured = listPlaces({ featured: true, pageSize: 8 });
    recent = listPlaces({ sort: 'newest', pageSize: 8 });
    categories = getCategoryTree();
    regions = getRegionsWithProvinces();
    sources = getActiveSources();
    for (const region of regions) {
      for (const province of region.provinces) {
        provinceNames.set(province.slug, province.nameTh);
      }
    }
  } catch (error) {
    setupError = error instanceof Error ? error.message : 'Could not load platform data.';
  }

  return (
    <div className="hero-glow">
      <section className="mx-auto flex w-full max-w-6xl flex-col items-center px-6 pb-12 pt-16 text-center sm:pt-20">
        <Badge variant="accent" className="mb-6">
          Nationwide discovery · open data · full attribution
        </Badge>
        <h1 className="max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
          Discover Thailand from{' '}
          <span className="bg-gradient-to-r from-accent to-accent-strong bg-clip-text text-transparent">
            verified data
          </span>
        </h1>
        <p className="mt-6 max-w-2xl text-balance text-base text-fg-muted sm:text-lg">
          Attractions, food, stays, and activities across every Thai province — aggregated from
          official open data sources with full attribution.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button size="lg" asChild>
            <Link href="/explore">
              Explore places <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button variant="outline" size="lg" asChild>
            <Link href="/regions">Browse regions</Link>
          </Button>
        </div>
      </section>

      {setupError ? (
        <section className="mx-auto w-full max-w-6xl px-6 pb-20">
          <Card className="border-warning/40 bg-warning-soft p-5 text-sm text-warning">
            <p className="font-medium">Data unavailable</p>
            <p className="mt-1 text-fg-muted">{setupError}</p>
            <p className="mt-2 text-xs text-fg-subtle">
              Run `npm run data:refresh` to build the verified dataset snapshot (docs/deployment.md).
            </p>
          </Card>
        </section>
      ) : (
        counts && (
          <>
            <section className="mx-auto grid w-full max-w-6xl gap-4 px-6 pb-8 sm:grid-cols-3">
              <StatCard value={counts.places} label="Places indexed" icon={MapPin} />
              <StatCard value={counts.provinces} label="Provinces covered" icon={Compass} />
              <StatCard value={counts.sources} label="Active data sources" icon={Database} />
            </section>

            <section className="mx-auto w-full max-w-6xl px-6 py-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Most complete records</h2>
                <Link href="/explore" className="text-sm text-accent hover:underline">
                  View all
                </Link>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {featured?.places.map((place) => (
                  <PlaceCard
                    key={place.id}
                    place={place}
                    provinceName={place.provinceSlug ? (provinceNames.get(place.provinceSlug) ?? null) : null}
                  />
                ))}
              </div>
            </section>

            <section className="mx-auto w-full max-w-6xl px-6 py-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Recently updated</h2>
                <Link href="/explore?sort=newest" className="text-sm text-accent hover:underline">
                  Explore everything
                </Link>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {recent?.places.map((place) => (
                  <PlaceCard
                    key={place.id}
                    place={place}
                    provinceName={place.provinceSlug ? (provinceNames.get(place.provinceSlug) ?? null) : null}
                  />
                ))}
              </div>
            </section>

            <section className="mx-auto w-full max-w-6xl px-6 py-6">
              <h2 className="text-lg font-semibold">Browse by category</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {categories.map((category) => (
                  <Link
                    key={category.slug}
                    href={`/explore?category=${category.slug}`}
                    className="group rounded-lg border border-border bg-surface p-4 transition-colors hover:border-accent/40"
                  >
                    <div className="flex items-center justify-between">
                      <p className="font-medium group-hover:text-accent">{category.nameTh}</p>
                      <Badge>{category.placeCount.toLocaleString('en-US')}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-fg-subtle">{category.nameEn}</p>
                  </Link>
                ))}
              </div>
            </section>

            <section className="mx-auto w-full max-w-6xl px-6 py-6">
              <h2 className="text-lg font-semibold">Browse by region</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {regions.map((region) => (
                  <Link
                    key={region.slug}
                    href={`/explore?region=${region.slug}`}
                    className="group rounded-lg border border-border bg-surface p-4 transition-colors hover:border-accent/40"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium group-hover:text-accent">{region.nameTh}</p>
                        <p className="text-xs text-fg-subtle">{region.nameEn}</p>
                      </div>
                      <Badge>{region.placeCount.toLocaleString('en-US')} places</Badge>
                    </div>
                  </Link>
                ))}
              </div>
            </section>

            <section className="mx-auto w-full max-w-6xl px-6 py-6 pb-16">
              <h2 className="flex items-center gap-2 text-lg font-semibold">
                <ShieldCheck className="h-5 w-5 text-success" /> Where our data comes from
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {sources.map((source) => (
                  <Card key={source.slug} className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <a
                        href={source.homepageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-fg hover:text-accent"
                      >
                        {source.name}
                      </a>
                      <Badge variant="success">{source.status}</Badge>
                    </div>
                    <p className="mt-1.5 text-xs text-fg-muted">{source.notes}</p>
                    <p className="mt-1.5 text-xs text-fg-subtle">
                      License: {source.license} · Updated {source.updateFrequency}
                    </p>
                  </Card>
                ))}
                <p className="text-xs text-fg-subtle sm:col-span-2">
                  Full provenance, refresh process, and known limitations:{' '}
                  <Link href="/about" className="text-accent hover:underline">
                    About & data sources
                  </Link>
                </p>
              </div>
            </section>
          </>
        )
      )}
    </div>
  );
}
