import type { Metadata } from 'next';
import Link from 'next/link';
import { EventCard, KIND_LABEL, RecurringRow } from '@/components/events/event-card';
import { EventIcon } from '@/components/ui/topic-icon';
import { EventsTabs } from '@/components/events/events-tabs';
import { SkyDecor } from '@/components/scenery/scenery';
import { THAI_MONTHS, formatThaiRange, todayInThailand } from '@/lib/dates';
import { eventsCheckedAt, getRecurringEvents, getUpcomingEvents, refreshEvents } from '@/lib/data-sources/events-store';
import { getProvinceList } from '@/lib/data-sources/store';
import type { EventKind } from '@/lib/data-sources/types';
import { clockText } from '@/lib/markets/hours';

export const metadata: Metadata = {
  title: 'งานเทศกาลที่กำลังจะมา ทั่วไทย',
  description: 'งานเทศกาล เคานต์ดาวน์ งานดอกไม้ และงานวิ่งที่กำลังจะมา นับถอยหลังวัน พร้อมที่มาของทุกงาน และจัดทริปไปงานได้ทันที',
};

export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; province?: string; kind?: string }>;
}) {
  const params = await searchParams;
  await refreshEvents();
  const provinces = [...getProvinceList()].sort((a, b) => a.nameTh.localeCompare(b.nameTh, 'th'));
  const names = new Map(provinces.map((p) => [p.slug, p.nameTh]));
  const province = params.province && names.has(params.province) ? params.province : undefined;
  const thisMonth = Number(todayInThailand().slice(5, 7));
  const choices = [0, 1, 2, 3].map((n) => ((thisMonth - 1 + n) % 12) + 1);
  const month = choices.includes(Number(params.month)) ? Number(params.month) : undefined;

  const kind = params.kind && params.kind in KIND_LABEL ? (params.kind as EventKind) : undefined;
  const events = getUpcomingEvents({ month, provinceSlug: province, kind });
  const checked = eventsCheckedAt();
  const checkedText = checked ? checkedLabel(new Date(checked)) : null;
  const yearly = kind ? [] : getRecurringEvents(month ? [month] : choices.slice(0, 3), province, 24);

  const href = (next: { month?: number; kind?: string }) => {
    const q = new URLSearchParams();
    if (next.month) q.set('month', String(next.month));
    if (next.kind) q.set('kind', next.kind);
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
        <EventsTabs active="events" />
        <h1 className="mt-5 font-display text-[32px] font-bold leading-[1.5] text-fg sm:text-[38px]">งานที่กำลังจะมา</h1>
        <p className="mt-1 max-w-2xl text-[15px] leading-relaxed text-fg-muted">
          พบ {events.length} งาน{checkedText && ` อัปเดตอัตโนมัติล่าสุด ${checkedText}`} งานที่จบแล้วหายไปเอง
          กดที่มาเพื่อเช็กกับผู้จัดก่อนเดินทาง
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <Link href={href({ kind })} className={chip(!month)} aria-current={!month ? 'true' : undefined}>
            ทั้งหมด
          </Link>
          {choices.map((m) => (
            <Link key={m} href={href({ month: m, kind })} className={chip(month === m)} aria-current={month === m ? 'true' : undefined}>
              {THAI_MONTHS[m - 1]}
            </Link>
          ))}
          <form action="/events" method="get" className="flex items-center gap-2 sm:ml-auto">
            {kind && <input type="hidden" name="kind" value={kind} />}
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

        <div className="mt-3 flex flex-wrap gap-2">
          {(Object.keys(KIND_LABEL) as EventKind[]).map((k) => (
            <Link
              key={k}
              href={href({ month, kind: kind === k ? undefined : k })}
              aria-current={kind === k ? 'true' : undefined}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13.5px] font-medium ${kind === k ? 'bg-fg text-white' : 'bg-white/70 text-fg hover:bg-white'}`}
            >
              <EventIcon kind={k} /> {KIND_LABEL[k].label}
            </Link>
          ))}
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
          รวบรวมอัตโนมัติจากปฏิทินวัฒนธรรม กระทรวงวัฒนธรรม, สำนักงานประชาสัมพันธ์จังหวัด, All Thai Event, Eventpop และ ททท. งานที่ประกาศเฉพาะในเพจหรือกลุ่มปิดจะไม่อยู่ในนี้
        </p>
      </div>
    </div>
  );
}

/** "วันนี้ 14.20 น." or "22 ธ.ค. 2569 14.20 น." in Thailand time. */
function checkedLabel(at: Date): string {
  const day = todayInThailand(at);
  const local = new Date(at.getTime() + 7 * 3_600_000);
  const time = `${clockText(local.getUTCHours() * 60 + local.getUTCMinutes())} น.`;
  return day === todayInThailand() ? `วันนี้ ${time}` : `${formatThaiRange(day)} ${time}`;
}
