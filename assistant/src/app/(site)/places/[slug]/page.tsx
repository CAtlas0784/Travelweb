import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ExternalLink, Globe, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { getPlaceBySlug } from '@/lib/data-sources/store';
import { Card, Badge, Separator } from '@/components/ui/primitives';
import { PlaceCard } from '@/components/places/place-card';
import { Markdown } from '@/components/content/markdown';
import { formatDate } from '@/lib/utils';

interface PlacePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PlacePageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const detail = getPlaceBySlug(slug);
    if (!detail) return { title: 'Place not found' };
    const title = detail.nameEn ?? detail.nameTh;
    const description =
      (detail.descriptionEn ?? detail.descriptionTh ?? '').slice(0, 155) || undefined;
    return {
      title,
      description,
      alternates: { canonical: `/places/${slug}` },
    };
  } catch {
    return { title: 'Place' };
  }
}

export default async function PlacePage({ params }: PlacePageProps) {
  const { slug } = await params;
  const detail = getPlaceBySlug(slug);
  if (!detail) notFound();

  const { province, region, categories, source, related } = detail;
  const description = detail.descriptionTh ?? detail.descriptionEn ?? '';

  return (
    <article className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <nav className="flex items-center gap-1.5 text-sm text-fg-muted" aria-label="Breadcrumb">
        <Link href="/explore" className="hover:text-accent">Explore</Link>
        {province && (
          <>
            <span>/</span>
            <Link href={`/provinces/${province.slug}`} className="hover:text-accent">
              {province.nameTh}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-fg">{detail.nameTh}</span>
      </nav>

      <header className="mt-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{detail.nameTh}</h1>
          {detail.nameEn && <p className="mt-1 text-lg text-fg-muted">{detail.nameEn}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            {categories.map((category) => (
              <Badge key={category.slug} variant={category.parentSlug === null ? 'accent' : 'default'}>
                {category.nameTh}
              </Badge>
            ))}
          </div>
        </div>
        <div className="flex flex-col items-end gap-2 text-sm text-fg-muted">
          {region && (
            <Link href={`/explore?region=${region.slug}`} className="flex items-center gap-1.5 hover:text-accent">
              <MapPin className="h-4 w-4" /> {region.nameTh}
            </Link>
          )}
          {detail.websiteUrl && (
            <a
              href={detail.websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-accent hover:underline"
            >
              <Globe className="h-4 w-4" /> Website <ExternalLink className="h-3 w-3" />
            </a>
          )}
          {detail.phone && (
            <span className="flex items-center gap-1.5">
              <Phone className="h-4 w-4" /> {detail.phone}
            </span>
          )}
        </div>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {detail.images.length > 0 ? (
            <div className="space-y-3">
              {detail.images.slice(0, 1).map((item) => (
                <figure key={item.url}>
                  <img
                    src={item.url}
                    alt={item.alt ?? detail.nameTh}
                    className="max-h-96 w-full rounded-lg border border-border object-cover"
                  />
                  {item.credit && (
                    <figcaption className="mt-1.5 text-xs text-fg-subtle">
                      Photo credit: {item.credit}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          ) : null}

          <Card className="p-6">
            <h2 className="font-semibold">About</h2>
            {description ? (
              <div className="message-content mt-3 text-fg-muted">
                <Markdown content={description} />
              </div>
            ) : (
              <p className="mt-3 text-sm text-fg-muted">
                No verified description is available yet — it will appear once a source provides
                it. Nothing is invented in the meantime.
              </p>
            )}
          </Card>

          <Card className="p-6">
            <h2 className="font-semibold">Practical information</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex gap-3">
                <dt className="w-32 shrink-0 text-fg-subtle">Address</dt>
                <dd className="text-fg-muted">
                  {detail.addressTh ??
                    [detail.districtNameTh, province?.nameTh].filter(Boolean).join(' · ') ??
                    'Unknown'}
                </dd>
              </div>
              <div className="flex gap-3">
                <dt className="w-32 shrink-0 text-fg-subtle">Opening hours</dt>
                <dd className="text-fg-muted">{detail.openingHoursRaw ?? 'Unknown'}</dd>
              </div>
              <div className="flex gap-3">
                <dt className="w-32 shrink-0 text-fg-subtle">Admission</dt>
                <dd className="text-fg-muted">{detail.admissionRaw ?? 'Unknown — check with the venue'}</dd>
              </div>
              <div className="flex gap-3">
                <dt className="w-32 shrink-0 text-fg-subtle">Coordinates</dt>
                <dd className="text-fg-muted">
                  {detail.latitude !== null && detail.longitude !== null ? (
                    <a
                      href={`https://www.openstreetmap.org/?mlat=${detail.latitude}&mlon=${detail.longitude}#map=15/${detail.latitude}/${detail.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-accent hover:underline"
                    >
                      {detail.latitude.toFixed(5)}, {detail.longitude.toFixed(5)} — view on map
                    </a>
                  ) : (
                    'Not available from sources'
                  )}
                </dd>
              </div>
            </dl>
          </Card>
        </div>

        <aside className="space-y-6">
          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-semibold">
              <ShieldCheck className="h-4 w-4 text-success" /> Source attribution
            </h2>
            {source ? (
              <div className="mt-3 text-sm text-fg-muted">
                <p>{source.attribution}</p>
                <p className="mt-1.5 text-xs text-fg-subtle">
                  License: {source.license}
                  {detail.lastUpdated ? ` · Source record updated ${formatDate(detail.lastUpdated)}` : ''}
                  {' · '}Snapshot: {detail.dataStatus === 'official' ? 'official open data' : detail.dataStatus}
                </p>
                {source.datasetUrl && (
                  <a
                    href={source.datasetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1 text-xs text-accent hover:underline"
                  >
                    Original dataset <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            ) : (
              <p className="mt-3 text-sm text-fg-muted">
                Provenance metadata for this record could not be resolved — treat the content as
                unverified.
              </p>
            )}
          </Card>

          {related.length > 0 && (
            <>
              <Separator />
              <section>
                <h2 className="font-semibold">Related places</h2>
                <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                  {related.map((relatedPlace) => (
                    <PlaceCard
                      key={relatedPlace.id}
                      place={relatedPlace}
                      provinceName={province?.nameTh ?? null}
                    />
                  ))}
                </div>
              </section>
            </>
          )}
        </aside>
      </div>
    </article>
  );
}
