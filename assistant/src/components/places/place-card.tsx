import Link from 'next/link';
import { MapPin } from 'lucide-react';
import { Card, Badge } from '@/components/ui/primitives';
import type { PlaceRecord } from '@/lib/data-sources/types';

export function PlaceCard({
  place,
  provinceName,
  locale = 'th',
}: {
  place: PlaceRecord;
  /** Resolved province display name (store lookups stay out of this component). */
  provinceName?: string | null;
  locale?: 'th' | 'en';
}) {
  const name = locale === 'th' ? place.nameTh : (place.nameEn ?? place.nameTh);
  const description = locale === 'th' ? place.descriptionTh : (place.descriptionEn ?? place.descriptionTh);
  const cover = place.images[0] ?? null;

  return (
    <Card className="group h-full overflow-hidden transition-colors hover:border-accent/40">
      <Link href={`/places/${place.slug}`} className="flex h-full flex-col">
        <div className="relative h-40 w-full overflow-hidden bg-surface-2">
          {cover ? (
            <img
              src={cover.url}
              alt={cover.alt ?? name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-fg-subtle">
              <MapPin className="h-8 w-8 opacity-40" />
            </div>
          )}
          {provinceName && (
            <Badge variant="accent" className="absolute left-2.5 top-2.5 backdrop-blur">
              {provinceName}
            </Badge>
          )}
        </div>
        <div className="flex flex-1 flex-col p-4">
          <h3 className="font-medium leading-snug">{name}</h3>
          {description && (
            <p className="mt-1.5 text-sm leading-relaxed text-fg-muted">
              {description.length > 150 ? `${description.slice(0, 150)}…` : description}
            </p>
          )}
          <div className="mt-auto flex items-center gap-2 pt-3 text-xs text-fg-subtle">
            {place.districtNameTh && <span>{place.districtNameTh}</span>}
            {place.admissionRaw && (
              <span className="rounded-full bg-surface-3 px-2 py-0.5">{place.admissionRaw.slice(0, 24)}</span>
            )}
          </div>
        </div>
      </Link>
    </Card>
  );
}

export function PlaceCardSkeleton() {
  return (
    <Card className="h-full overflow-hidden">
      <div className="h-40 w-full animate-pulse bg-surface-3" />
      <div className="p-4">
        <div className="h-5 w-3/4 animate-pulse rounded bg-surface-3" />
        <div className="mt-2 h-4 w-full animate-pulse rounded bg-surface-3" />
        <div className="mt-1 h-4 w-2/3 animate-pulse rounded bg-surface-3" />
      </div>
    </Card>
  );
}
