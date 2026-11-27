import Link from 'next/link';
import {
  ArrowRight,
  Compass,
  Database,
  MapPin,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, Badge } from '@/components/ui/primitives';

/**
 * Homepage — Phase 2 interim. The final data-driven homepage (featured
 * places, categories, regions, recent additions) lands with the dynamic
 * core; this version makes an honest statement of what the platform is
 * and contains no fabricated content.
 */

const PILLARS = [
  {
    icon: Database,
    title: 'Structured open data',
    body: 'Places, events, and guides are stored in a normalized Supabase PostgreSQL schema with a full geo hierarchy — country, regions, provinces, districts, subdistricts — ready for nationwide coverage.',
  },
  {
    icon: ShieldCheck,
    title: 'Provenance by default',
    body: 'Every imported record keeps its source, original URL, retrieval time, and license. Unverified facts stay unknown instead of becoming invented opening hours or prices.',
  },
  {
    icon: MapPin,
    title: 'Built for maps',
    body: 'Coordinates, province/district links, and a PostGIS-ready data model prepare the platform for map-based discovery and distance filtering across all 77 provinces.',
  },
  {
    icon: Sparkles,
    title: 'AI-ready, AI-free',
    body: 'Clean service boundaries and normalized data leave room for a future AI layer — but the current platform runs fully, and deliberately, without any AI keys.',
  },
] as const;

export default function HomePage() {
  return (
    <div className="hero-glow">
      <section className="mx-auto flex w-full max-w-6xl flex-col items-center px-6 pb-16 pt-20 text-center sm:pt-24">
        <Badge variant="accent" className="mb-6">
          Nationwide discovery platform · in active development
        </Badge>
        <h1 className="max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
          Discover Thailand from{' '}
          <span className="bg-gradient-to-r from-accent to-accent-strong bg-clip-text text-transparent">
            verified data
          </span>
        </h1>
        <p className="mt-6 max-w-2xl text-balance text-base text-fg-muted sm:text-lg">
          Attractions, food, stays, events, and local guides across every Thai province —
          aggregated from official open data sources with full attribution, then curated by
          administrators.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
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

      <section className="mx-auto grid w-full max-w-6xl gap-4 px-6 pb-24 sm:grid-cols-2">
        {PILLARS.map(({ icon: Icon, title, body }) => (
          <Card key={title} className="transition-colors hover:border-accent/40">
            <div className="p-6">
              <span className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg border border-accent/25 bg-accent-soft text-accent">
                <Icon className="h-5 w-5" />
              </span>
              <h2 className="font-semibold">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-fg-muted">{body}</p>
            </div>
          </Card>
        ))}
      </section>

      <section className="border-t border-border">
        <div className="mx-auto w-full max-w-6xl px-6 py-10">
          <div className="flex items-start gap-3 rounded-lg border border-accent/25 bg-accent-soft/50 p-4 text-sm text-fg-muted">
            <Compass className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <p>
              <span className="font-medium text-fg">Content status:</span> the discovery dataset
              is being assembled from the Tourism Authority of Thailand Open Data Catalog and
              data.go.th. Pages fill with real records as each source is connected and verified —
              there is no placeholder content by design.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
