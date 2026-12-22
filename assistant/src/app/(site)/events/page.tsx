import type { Metadata } from 'next';
import Link from 'next/link';
import { EventCard, RecurringRow } from '@/components/events/event-card';
import { SkyDecor } from '@/components/scenery/scenery';
import { THAI_MONTHS, todayInThailand } from '@/lib/dates';
import { eventsSourceUpdated, getRecurringEvents, getUpcomingEvents } from '@/lib/data-sources/events-store';
import { getProvinceList } from '@/lib/data-sources/store';

export const metadata: Metadata = {
  title: 'งานเทศกาลที่กำลังจะมา ทั่วไทย',
  description: 'งานเทศกาล เคานต์ดาวน์ งานดอกไม้ และงานวิ่งที่กำลังจะมา นับถอยหลังวัน พร้อมที่มาของทุกงาน และจัดทริปไปงานได้ทันที',
};

export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; province?: string }>;
}) {
  const params = await searchParams;
  const provinces = [...getProvinceList()].sort((a, b) => a.nameTh.localeCompare(b.nameTh, 'th'));
  const names = new Map(provinces.map((p) => [p.slug, p.nameTh]));
  const province = params.province && names.has(params.province) ? params.province : undefined;
  const thisMonth = Number(todayInThailand().slice(5, 7));
  const choices = [0, 1, 2, 3].map((n) => ((thisMonth - 1 + n) % 12) + 1);
  const month = choices.includes(Number(params.month)) ? Number(params.month) : undefined;

  const events = getUpcomingEvents({ month, provinceSlug: province });
  const yearly = getRecurringEvents(month ? [month] : choices.slice(0, 3), province, 24);

  const href = (next: { month?: number }) => {
    const q = new URLSearchParams();
    if (next.month) q.set('month', String(next.month));
    if (province) q.set('province', province);
    return `/events${q.size > 0 ? `?${q}` : ''}`;
  };
  const chip = (active: boolean) =>
    `press rounded-full px-4 py-2 font-display text-[14px] font-semibold ${
      active ? 'bg-accent text-white' : 'bg-white text-fg shadow-[0_3px_0_rgba(80,50,30,0.12)] hover:bg-orange-soft'
    }`;

  return (
    <div className="relative overflow-hidden">
      <SkyDecor className="opacity-80" />
      <div className="relative mx-auto w-full max-w-6xl px-4 py-10 sm:px-8">
        <h1 className="font-display text-[32px] font-bold leading-[1.5] text-fg sm:text-[38px]">งานที่กำลังจะมา</h1>
        <p className="mt-1 max-w-2xl text-[15px] leading-relaxed text-fg-muted">
          งานที่จบแล้วจะหายไปเองทุกวัน กดที่มาเพื่อเช็กกำหนดการล่าสุดกับผู้จัดก่อนเดินทาง
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <Link href={href({})} className={chip(!month)} aria-current={!month ? 'true' : undefined}>
            ทั้งหมด
          </Link>
          {choices.map((m) => (
            <Link key={m} href={href({ month: m })} className={chip(month === m)} aria-current={month === m ? 'true' : undefined}>
              {THAI_MONTHS[m - 1]}
            </Link>
          ))}
          <form action="/events" method="get" className="flex items-center gap-2 sm:ml-auto">
            {month && <input type="hidden" name="month" value={month} />}
            <label htmlFor="ev-province" className="sr-only">
              จังหวัด
            </label>
            <select
              id="ev-province"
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

        {events.length > 0 ? (
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {events.map((event) => (
              <EventCard key={event.id} event={event} provinceName={names.get(event.provinceSlug) ?? ''} />
            ))}
          </div>
        ) : (
          <p className="mt-8 rounded-2xl bg-white p-6 text-[15px] text-fg-muted">
            ยังไม่พบงานที่ประกาศวันแล้วตามที่เลือก ลองเลือกเดือนอื่นหรือทุกจังหวัด
          </p>
        )}

        {yearly.length > 0 && (
          <section className="mt-14">
            <h2 className="font-display text-[22px] font-bold text-fg">มักจัดช่วงนี้ทุกปี</h2>
            <p className="mt-1 max-w-2xl text-[14px] text-fg-muted">
              ดูจากสถิติย้อนหลังของ ททท. เท่านั้น ยังไม่ยืนยันว่าปีนี้จัดหรือจัดวันไหน
            </p>
            <ul className="mt-5 grid gap-3 md:grid-cols-2">
              {yearly.map((event) => (
                <RecurringRow key={event.id} event={event} provinceName={names.get(event.provinceSlug) ?? ''} />
              ))}
            </ul>
          </section>
        )}
        <p className="mt-8 text-[12px] text-fg-muted">
          ข้อมูลสถิติ: ททท. Open Data (ไฟล์อัปเดต {eventsSourceUpdated ?? 'ไม่ทราบวันที่'}) · งานที่มีวันที่รวบรวมจากหน้าที่ลิงก์ไว้ในแต่ละการ์ด
        </p>
      </div>
    </div>
  );
}
