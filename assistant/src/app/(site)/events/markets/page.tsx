import type { Metadata } from 'next';
import Link from 'next/link';
import { EventsTabs } from '@/components/events/events-tabs';
import { MarketCard } from '@/components/events/market-card';
import { SkyDecor } from '@/components/scenery/scenery';
import { getProvinceList } from '@/lib/data-sources/store';
import { isOpenAt, thaiClock } from '@/lib/markets/hours';
import { marketsOn } from '@/lib/markets/store';

export const metadata: Metadata = {
  title: 'ถนนคนเดินและตลาดนัดที่เปิดวันนี้ ทั่วไทย',
  description: 'ดูว่าวันนี้มีถนนคนเดิน ตลาดนัด ตลาดน้ำ และไนท์มาร์เก็ตที่ไหนเปิดอยู่บ้าง แยกตามวันและจังหวัด',
};

const NAMES = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสฯ', 'ศุกร์', 'เสาร์'];

export default async function MarketsPage({
  searchParams,
}: {
  searchParams: Promise<{ day?: string; province?: string }>;
}) {
  const params = await searchParams;
  const provinces = [...getProvinceList()].sort((a, b) => a.nameTh.localeCompare(b.nameTh, 'th'));
  const names = new Map(provinces.map((p) => [p.slug, p.nameTh]));
  const province = params.province && names.has(params.province) ? params.province : undefined;
  const clock = thaiClock();
  const ahead = /^[1-6]$/.test(params.day ?? '') ? Number(params.day) : 0;
  const day = (clock.day + ahead) % 7;

  // Today: open now first, then opening later, then already closed.
  const rank = (m: { open: number | null; close: number | null; days: number[] }) =>
    isOpenAt(m, clock) ? 0 : m.open !== null && clock.minutes >= m.open ? 2 : 1;
  const all = marketsOn(day, province);
  const markets = ahead === 0 ? [...all].sort((a, b) => rank(a) - rank(b)) : all;
  const open = ahead === 0 ? markets.filter((m) => isOpenAt(m, clock)).length : 0;

  const href = (n: number) => {
    const q = new URLSearchParams();
    if (n > 0) q.set('day', String(n));
    if (province) q.set('province', province);
    return `/events/markets${q.size > 0 ? `?${q}` : ''}`;
  };

  return (
    <div className="relative overflow-hidden">
      <SkyDecor className="opacity-80" />
      <div className="relative mx-auto w-full max-w-6xl px-4 py-10 sm:px-8">
        <EventsTabs active="markets" />
        <h1 className="mt-5 font-display text-[30px] font-bold leading-[1.5] text-fg sm:text-[38px]">
          {ahead === 0 ? 'วันนี้ไปเดินตลาดไหนดี' : `ตลาดที่เปิดวัน${NAMES[day]}`}
        </h1>
        <p className="mt-1 max-w-2xl text-[15px] leading-relaxed text-fg-muted">
          {markets.length > 0
            ? `พบ ${markets.length} แห่ง${province ? `ใน${names.get(province)}` : 'ทั่วไทย'}${ahead === 0 ? ` กำลังเปิดอยู่ตอนนี้ ${open} แห่ง` : ''}`
            : 'ยังไม่พบตลาดในวันและจังหวัดที่เลือก ลองเปลี่ยนวันหรือดูทุกจังหวัด'}
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          {[0, 1, 2, 3, 4, 5, 6].map((n) => (
            <Link
              key={n}
              href={href(n)}
              aria-current={n === ahead ? 'true' : undefined}
              className={`press rounded-full px-4 py-2 font-display text-[14px] font-semibold ${n === ahead ? 'bg-accent text-white' : 'bg-white text-fg shadow-[0_3px_0_rgba(80,50,30,0.12)] hover:bg-orange-soft'}`}
            >
              {n === 0 ? 'วันนี้' : n === 1 ? 'พรุ่งนี้' : NAMES[(clock.day + n) % 7]}
            </Link>
          ))}
          <form action="/events/markets" method="get" className="flex items-center gap-2 lg:ml-auto">
            {ahead > 0 && <input type="hidden" name="day" value={ahead} />}
            <label htmlFor="mk-province" className="sr-only">
              จังหวัด
            </label>
            <select
              id="mk-province"
              name="province"
              defaultValue={province ?? ''}
              className="h-10 rounded-full border border-border bg-white px-4 text-[14px] text-fg"
            >
              <option value="">ทุกจังหวัด</option>
              {provinces.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.nameTh}
                </option>
              ))}
            </select>
            <button type="submit" className="pill-button press h-10 px-5 text-[14px]">
              กรอง
            </button>
          </form>
        </div>

        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {markets.map((market) => (
            <MarketCard key={market.id} market={market} provinceName={names.get(market.provinceSlug) ?? ''} live={ahead === 0} />
          ))}
        </ul>
        <p className="mt-8 text-[12.5px] leading-relaxed text-fg-muted">
          สถานะเปิดหรือปิดคำนวณจากวันและเวลาเปิดปกติของแต่ละแห่ง ไม่ได้เช็กกับตลาดแบบสด บางแห่งอาจหยุดวันฝนตกหรือเลิกจัดแล้ว
          ข้อมูลจาก ททท. และ © OpenStreetMap contributors (ODbL)
        </p>
      </div>
    </div>
  );
}
