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
 * How many degrees a polaroid is rotated so a grid looks hand-placed.
 * Must be deterministic (same card -> same angle on server and client,
 * otherwise hydration mismatches) and small (about ±3°) so text stays easy
 * to read.
 *
 * @param slug  stable identity of the place
 * @param index position of the card in its grid (0 when unknown)
 */
function polaroidTilt(slug: string, index: number): number {
  // TODO(human): derive a stable angle in degrees from `slug` and/or `index`
  // (e.g. alternate by index, or hash the slug into a small range).
  void slug;
  void index;
  return 0;
}

/**
 * Place card as a polaroid: a white-bordered photo with a handwritten
 * caption. When the record carries a real photo it is shown (with credit);
 * otherwise the picture is the place's REAL location — a coral pin on the
 * self-drawn Thailand outline at the record's own coordinates. Never stock
 * imagery.
 */
export function PlaceCard({
  place,
  provinceName,
  locale = 'th',
  index = 0,
  note,
}: {
  place: PlaceRecord;
  /** Resolved province display name (store lookups stay out of this component). */
  provinceName?: string | null;
  locale?: 'th' | 'en';
  /** Position in the grid; only used to vary the polaroid tilt. */
  index?: number;
  /** Why this card is shown (e.g. recommender reasons). */
  note?: string;
}) {
  const name = locale === 'th' ? place.nameTh : (place.nameEn ?? place.nameTh);
  const description = locale === 'th' ? place.descriptionTh : (place.descriptionEn ?? place.descriptionTh);
  const hasCoords = place.latitude !== null && place.longitude !== null;
  const marker = hasCoords
    ? projectPoint(place.longitude as number, place.latitude as number)
    : null;
  const photo = place.images?.[0] ?? null;
  const tilt = polaroidTilt(place.slug, index);

  return (
    <div
      className="h-full transition-transform duration-300 hover:z-10"
      style={{ transform: tilt ? `rotate(${tilt}deg)` : undefined }}
    >
      <TiltShell className="h-full">
        <Link
          href={`/places/${place.slug}`}
          className="group polaroid flex h-full flex-col pb-4 transition-shadow hover:shadow-[0_18px_34px_rgba(60,40,30,0.3)]"
        >
          <div className="relative h-40 w-full overflow-hidden rounded-[3px] bg-[#bfe6fb]">
            {photo ? (
              <img
                src={photo.url}
                alt={photo.alt ?? name}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
              />
            ) : marker ? (
              <svg
                viewBox={THAILAND_VIEWBOX}
                className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]"
                aria-hidden
              >
                <path
                  d={THAILAND_PATH}
                  fill="#7fd05a"
                  stroke="#fffaf0"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <circle cx={marker.x} cy={marker.y} r="16" fill="rgba(238,106,75,.25)" />
                <circle cx={marker.x} cy={marker.y} r="7" fill="#ee6a4b" stroke="#ffffff" strokeWidth="2.5" />
              </svg>
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2">
                <MapPin className="h-6 w-6 text-fg-subtle opacity-60" aria-hidden />
                <span className="text-[11.5px] text-fg-muted">ไม่มีพิกัดจากแหล่งข้อมูล</span>
              </div>
            )}
            {provinceName && (
              <span className="absolute left-2 top-2 rounded-full bg-pill px-3 py-0.5 font-display text-[12px] font-bold text-white shadow-[0_2px_0_rgba(168,52,26,0.35)]">
                {provinceName}
              </span>
            )}
          </div>

          <div className="flex flex-1 flex-col px-1.5 pt-3">
            <h3 className="font-display text-[17px] font-bold leading-snug text-fg">{name}</h3>
            {note && (
              <p className="mt-1 text-[12px] font-medium text-jade">✓ {note}</p>
            )}
            {description && (
              <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-fg-muted">
                {description.length > 140 ? `${description.slice(0, 140)}…` : description}
              </p>
            )}
            <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-3 text-[12px] text-fg-muted">
              <span className="sr-only">ขอบเขต: {THAILAND_ATTRIBUTION}</span>
              {place.districtNameTh && <span>{place.districtNameTh}</span>}
              {place.admissionRaw && (
                <span className="rounded-full bg-orange-soft px-2 py-0.5 text-fg">
                  {place.admissionRaw.slice(0, 26)}
                </span>
              )}
            </div>
            {photo?.credit && (
              <p className="mt-1.5 line-clamp-1 text-[10.5px] text-fg-subtle">ภาพ: {photo.credit}</p>
            )}
          </div>
        </Link>
      </TiltShell>
    </div>
  );
}

export function PlaceCardSkeleton() {
  return (
    <div className="polaroid h-full pb-4">
      <div className="h-40 w-full animate-pulse rounded-[3px] bg-surface-3" />
      <div className="px-1.5 pt-3">
        <div className="h-5 w-3/4 animate-pulse rounded bg-surface-3" />
        <div className="mt-2 h-4 w-full animate-pulse rounded bg-surface-3" />
        <div className="mt-1 h-4 w-2/3 animate-pulse rounded bg-surface-3" />
      </div>
    </div>
  );
}
