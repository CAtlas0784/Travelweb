import Link from 'next/link';
import { RefreshCw, X } from 'lucide-react';
import { marketTime } from '@/components/events/market-card';
import { formatThaiRange } from '@/lib/dates';
import { thumb } from '@/lib/images';
import { THEMES } from '@/lib/recommend';
import { entryFeeText } from '@/lib/trip/fees';
import { swapFor, type TripPlan } from '@/lib/trip/planner';
import { tripHref } from '@/lib/trip/request';
import { DAY_COLORS } from './day-colors';
import { sitePath } from '@/lib/site';

/** One day: numbered stops with swap/remove links (plain links — no client JS). */
export function PlanDayCard({ plan, dayIndex }: { plan: TripPlan; dayIndex: number }) {
  const day = plan.days[dayIndex];
  const color = DAY_COLORS[dayIndex % DAY_COLORS.length];
  const withDay = (change: (slugs: string[]) => string[]) =>
    tripHref({ ...plan.trip, days: (plan.trip.days ?? []).map((d, i) => (i === dayIndex ? change(d) : d)) });
  const small =
    'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12.5px] font-medium text-fg-muted hover:bg-orange-soft hover:text-fg';

  return (
    <section className="rounded-3xl bg-white p-5 shadow-[0_8px_22px_rgba(80,50,30,0.12)] print:break-inside-avoid">
      <h2 className="flex items-center gap-3 font-display text-[19px] font-bold text-fg">
        <span className="rounded-full px-3.5 py-1 text-[15px] text-white" style={{ background: color }}>
          วันที่ {dayIndex + 1}
        </span>
        {formatThaiRange(day.date)}
      </h2>
      {day.stops.length === 0 && (
        <p className="mt-3 text-[14.5px] text-fg-muted">วันนี้ยังว่าง เหมาะกับพักผ่อนหรือเผื่อเวลาเดินทาง</p>
      )}
      <ol className="mt-2 divide-y divide-border">
        {day.stops.map(({ place, matched, kmFromPrevious }, n) => {
          const swap = swapFor(plan, dayIndex, n);
          const facts = [
            place.districtNameTh,
            kmFromPrevious !== null ? `ห่างจากจุดก่อนหน้า ${kmFromPrevious} กม. (เส้นตรง)` : null,
            entryFeeText(place.admissionRaw) ?? 'ไม่ทราบค่าเข้า',
          ].filter(Boolean);
          return (
            <li key={place.slug} className="flex gap-3.5 py-4">
              <span
                className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full font-display text-[14px] font-bold text-white"
                style={{ background: color }}
              >
                {n + 1}
              </span>
              <div className="min-w-0 flex-1">
                <Link
                  href={`/places/${place.slug}`}
                  className="font-display text-[17px] font-bold leading-snug text-fg hover:text-accent"
                >
                  {place.nameTh}
                </Link>
                <p className="mt-0.5 text-[13px] text-fg-muted">{facts.join(' · ')}</p>
                {matched.length > 0 && (
                  <p className="mt-1 text-[12.5px] font-medium text-jade">
                    ตรงกับที่ชอบ: {matched.map((id) => THEMES.find((t) => t.id === id)?.label).join(', ')}
                  </p>
                )}
                {place.descriptionTh && (
                  <p className="mt-1 line-clamp-2 text-[14px] leading-relaxed text-fg-muted">{place.descriptionTh}</p>
                )}
                <div className="-ml-2.5 mt-1.5 flex flex-wrap gap-1 print:hidden">
                  {swap && (
                    <Link
                      scroll={false}
                      prefetch={false}
                      href={withDay((slugs) => slugs.map((s) => (s === place.slug ? swap.slug : s)))}
                      className={small}
                    >
                      <RefreshCw className="h-3.5 w-3.5 shrink-0" aria-hidden />
                      เปลี่ยนเป็น {swap.nameTh.length > 26 ? `${swap.nameTh.slice(0, 25)}…` : swap.nameTh}
                    </Link>
                  )}
                  <Link
                    scroll={false}
                    prefetch={false}
                    href={withDay((slugs) => slugs.filter((s) => s !== place.slug))}
                    className={small}
                    aria-label={`เอา ${place.nameTh} ออก`}
                  >
                    <X className="h-3.5 w-3.5" aria-hidden /> เอาออก
                  </Link>
                </div>
              </div>
              {place.images[0] && (
                <img
                  src={thumb(place.images[0].url, 250)}
                  alt=""
                  loading="lazy"
                  className="hidden h-24 w-32 shrink-0 rounded-xl object-cover sm:block"
                />
              )}
            </li>
          );
        })}
      </ol>
      {day.markets.length > 0 && (
        <div className="mt-2 rounded-2xl bg-jade-soft px-4 py-3">
          <p className="font-display text-[14.5px] font-bold text-fg">ถนนคนเดินและตลาดที่เปิดวันนี้ ใกล้แผน</p>
          <ul className="mt-1 space-y-1">
            {day.markets.map((market) => (
              <li key={market.id} className="text-[14px] text-fg">
                <a href={sitePath(market.href)} className="font-medium underline decoration-fg/30 underline-offset-2 hover:text-accent">
                  {market.nameTh}
                </a>
                <span className="text-fg-muted">
                  {' '}
                  · {marketTime(market)} · ห่าง {market.km} กม.
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {day.events.length > 0 && (
        <div className="mt-2 rounded-2xl bg-orange-soft px-4 py-3">
          <p className="font-display text-[14.5px] font-bold text-fg">งานในจังหวัดที่ตรงวันนี้</p>
          <ul className="mt-1 space-y-1">
            {day.events.slice(0, 4).map((event) => (
              <li key={event.id} className="text-[14px] text-fg">
                <a
                  href={event.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium underline decoration-fg/30 underline-offset-2 hover:text-accent"
                >
                  {event.nameTh}
                </a>
                {event.venue && <span className="text-fg-muted"> · {event.venue}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
