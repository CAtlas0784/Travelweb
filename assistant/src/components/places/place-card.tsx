import Link from 'next/link';
import { TiltShell } from '@/components/motion/tilt-shell';
import { MapPin } from 'lucide-react';
import {
  THAILAND_ATTRIBUTION,
  THAILAND_PATH,
  THAILAND_VIEWBOX,
  projectPoint,
} from '@/lib/geo/thailand';
import type { PlaceRecord } from '@/lib/data-sources/types';

/**
 * Place card in the Gold Manuscript Atlas world. The dataset carries no
 * photographs, so the card's visual identity is the place's REAL location:
 * a gold locator on the self-drawn Thailand outline at the record's own
 * coordinates — real geography, never stock imagery.
 */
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
  const hasCoords = place.latitude !== null && place.longitude !== null;
  const marker = hasCoords
    ? projectPoint(place.longitude as number, place.latitude as number)
    : null;

  return (
    <TiltShell className="h-full">
    <Link
      href={`/places/${place.slug}`}
      className="group chart-frame flex h-full flex-col overflow-hidden rounded-md bg-surface transition-colors hover:border-border-strong"
    >
      <div className="map-plate relative h-36 w-full bg-[#12100d]">
        {marker && (
          <svg
            viewBox={THAILAND_VIEWBOX}
            className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]"
            aria-hidden
          >
            <path
              d={THAILAND_PATH}
              fill="rgba(46,196,160,.16)"
              stroke="rgba(255,160,51,.85)"
              strokeWidth="1.6"
            />
            <circle cx={marker.x} cy={marker.y} r="7" fill="#ffa033" stroke="#0d1830" strokeWidth="2" />
            <circle cx={marker.x} cy={marker.y} r="16" fill="rgba(255,160,51,.15)" />
          </svg>
        )}
        {!marker && (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2">
            <MapPin className="h-6 w-6 text-fg-subtle opacity-50" aria-hidden />
            <span className="text-[11px] text-fg-subtle">ไม่มีพิกัดจากแหล่งข้อมูล</span>
          </div>
        )}
        {provinceName && (
          <span className="absolute left-2.5 top-2.5 rounded-full border border-border bg-background/85 px-2.5 py-0.5 text-[11px] text-accent-strong">
            {provinceName}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display text-[17px] font-semibold leading-snug text-fg">{name}</h3>
        {description && (
          <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-fg-muted">
            {description.length > 140 ? `${description.slice(0, 140)}…` : description}
          </p>
        )}
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-3 text-[12px] text-fg-subtle">
          <span className="sr-only">ขอบเขต: {THAILAND_ATTRIBUTION}</span>
          {place.districtNameTh && <span>{place.districtNameTh}</span>}
          {place.admissionRaw && (
            <span className="rounded-full bg-surface-2 px-2 py-0.5">{place.admissionRaw.slice(0, 26)}</span>
          )}
        </div>
      </div>
    </Link>
    </TiltShell>
  );
}

export function PlaceCardSkeleton() {
  return (
    <div className="chart-frame h-full overflow-hidden rounded-md bg-surface">
      <div className="h-36 w-full animate-pulse bg-surface-2" />
      <div className="p-4">
        <div className="h-5 w-3/4 animate-pulse rounded bg-surface-2" />
        <div className="mt-2 h-4 w-full animate-pulse rounded bg-surface-2" />
        <div className="mt-1 h-4 w-2/3 animate-pulse rounded bg-surface-2" />
      </div>
    </div>
  );
}
