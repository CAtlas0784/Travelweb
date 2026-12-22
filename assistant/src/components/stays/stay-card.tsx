import { ExternalLink, MapPin, Phone, Star } from 'lucide-react';
import type { StayRecord } from '@/lib/data-sources/types';

type StayWithDistance = StayRecord & { distanceKm?: number };

export function priceText(stay: Pick<StayRecord, 'low' | 'high'>): string {
  const n = (v: number) => v.toLocaleString('th-TH');
  return stay.low === stay.high ? `${n(stay.low)} บาท` : `${n(stay.low)}–${n(stay.high)} บาท`;
}

export function mapsHref(stay: StayRecord): string {
  const query = stay.lat !== null ? `${stay.nameTh} ${stay.lat},${stay.lng}` : `${stay.nameTh} ${stay.districtTh ?? ''}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

function telHref(phone: string): string | null {
  const digits = phone.match(/\+?\d[\d\s-]{7,}\d/)?.[0].replace(/[\s-]/g, '');
  return digits ? `tel:${digits}` : null;
}

export function StayLinks({ stay }: { stay: StayRecord }) {
  const tel = stay.phone ? telHref(stay.phone) : null;
  const link = 'inline-flex items-center gap-1 text-[13px] font-medium text-accent hover:underline';
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1.5">
      {tel && (
        <a href={tel} className={link}>
          <Phone className="h-3.5 w-3.5" aria-hidden /> โทรถามห้องว่าง
        </a>
      )}
      {stay.website && (
        <a href={stay.website} target="_blank" rel="noopener noreferrer nofollow" className={link}>
          เว็บที่พัก <ExternalLink className="h-3 w-3" aria-hidden />
        </a>
      )}
      <a href={mapsHref(stay)} target="_blank" rel="noopener noreferrer" className={link}>
        ดูรีวิวและเส้นทางใน Google Maps <ExternalLink className="h-3 w-3" aria-hidden />
      </a>
    </div>
  );
}

export function StayCard({ stay, provinceName }: { stay: StayWithDistance; provinceName?: string }) {
  return (
    <article className="flex h-full flex-col rounded-2xl bg-white p-4 shadow-[0_8px_20px_rgba(80,50,30,0.12)]">
      <h3 className="font-display text-[16.5px] font-bold leading-snug text-fg">{stay.nameTh}</h3>
      <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[13px] text-fg-muted">
        {stay.typeTh && <span>{stay.typeTh}</span>}
        {stay.star && (
          <span className="inline-flex" role="img" aria-label={`${stay.star} ดาว`}>
            {Array.from({ length: stay.star }, (_, i) => (
              <Star key={i} className="h-3.5 w-3.5 fill-current" aria-hidden />
            ))}
          </span>
        )}
        <span className="inline-flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5" aria-hidden />
          {[stay.districtTh, provinceName].filter(Boolean).join(', ')}
        </span>
        {stay.distanceKm !== undefined && <span className="font-semibold text-jade">ห่าง {stay.distanceKm} กม.</span>}
      </p>
      <p className="mt-2 text-[14px] text-fg">
        <b className="font-display text-[18px]">{priceText(stay)}</b> / ห้อง / คืน
      </p>
      <p className="mb-3 mt-0.5 text-[12px] text-fg-muted">
        ราคาอ้างอิง ททท. ข้อมูลปี {Number(stay.updated.slice(0, 4)) + 543}
      </p>
      <div className="mt-auto">
        <StayLinks stay={stay} />
      </div>
    </article>
  );
}

export function StayRow({ stay }: { stay: StayWithDistance }) {
  return (
    <li className="py-2.5">
      <a href={mapsHref(stay)} target="_blank" rel="noopener noreferrer" className="group flex items-baseline justify-between gap-3">
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium text-fg group-hover:text-accent">{stay.nameTh}</span>
          <span className="text-[12px] text-fg-muted">
            {stay.typeTh}
            {stay.distanceKm !== undefined && ` · ${stay.distanceKm} กม.`}
          </span>
        </span>
        <span className="shrink-0 text-[13px] font-semibold text-jade">{priceText(stay)}</span>
      </a>
    </li>
  );
}
