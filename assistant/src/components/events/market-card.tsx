import Link from 'next/link';
import { MapPin } from 'lucide-react';
import type { Market } from '@/lib/markets/build';
import { clockText, daysText, isOpenAt, thaiClock } from '@/lib/markets/hours';

export function marketTime(market: Market): string {
  if (market.open === null || market.close === null) return daysText(market.days);
  return `${daysText(market.days)} ${clockText(market.open)}–${clockText(market.close)} น.`;
}

/** `live` is for today's list: shows whether it is open at this minute. */
export function MarketCard({ market, provinceName, live }: { market: Market; provinceName: string; live: boolean }) {
  const clock = thaiClock();
  const open = live && isOpenAt(market, clock);
  const later = live && !open && market.open !== null && clock.minutes < market.open;
  const status = open
    ? `เปิดอยู่ ถึง ${clockText(market.close as number)} น.`
    : later
      ? `เปิด ${clockText(market.open as number)} น.`
      : live && market.open !== null
        ? 'ปิดแล้ววันนี้'
        : null;
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${market.nameTh} ${market.lat},${market.lng}`)}`;
  return (
    <li className="flex h-full flex-col rounded-2xl bg-white p-4 shadow-[0_8px_20px_rgba(80,50,30,0.12)]">
      {status && (
        <span
          className={`self-start rounded-full px-2.5 py-0.5 text-[12.5px] font-semibold ${open ? 'bg-jade-soft text-jade' : later ? 'bg-orange-soft text-fg' : 'bg-surface-2 text-fg-muted'}`}
        >
          {status}
        </span>
      )}
      <h3 className="mt-1.5 font-display text-[16.5px] font-bold leading-snug text-fg">
        {market.source === 'tat' ? (
          <Link href={market.href} className="hover:text-accent">
            {market.nameTh}
          </Link>
        ) : (
          market.nameTh
        )}
      </h3>
      <p className="mt-1 text-[14px] text-fg">{marketTime(market)}</p>
      <p className="mb-2 mt-0.5 flex items-center gap-1 text-[13px] text-fg-muted">
        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden /> {provinceName}
      </p>
      <p className="mt-auto flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
        <a href={maps} target="_blank" rel="noopener noreferrer" className="font-medium text-accent hover:underline">
          เปิดแผนที่
        </a>
        <a
          href={market.source === 'tat' ? 'https://datacatalog.tat.or.th/dataset/tourist-attraction' : market.href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-fg-muted hover:underline"
        >
          {market.source === 'tat' ? 'ททท.' : 'OpenStreetMap'}
          {market.year ? ` ข้อมูลปี ${market.year + 543}` : ''}
        </a>
      </p>
    </li>
  );
}
