import Link from 'next/link';
import { ExternalLink, MapPin } from 'lucide-react';
import { THAI_MONTHS, addDays, daysBetween, formatThaiRange, todayInThailand } from '@/lib/dates';
import type { EventKind, EventRecord, RecurringEvent } from '@/lib/data-sources/types';

export const KIND_LABEL: Record<EventKind, { label: string; emoji: string }> = {
  countdown: { label: 'เคานต์ดาวน์', emoji: '🎆' },
  festival: { label: 'เทศกาล ประเพณี', emoji: '🎪' },
  flower: { label: 'ดอกไม้', emoji: '🌷' },
  food: { label: 'อาหาร', emoji: '🍜' },
  music: { label: 'คอนเสิร์ต ปาร์ตี้', emoji: '🎵' },
  sport: { label: 'วิ่ง กีฬา', emoji: '🏃' },
  art: { label: 'ศิลปะ', emoji: '🎨' },
  other: { label: 'กิจกรรม', emoji: '📌' },
};

/** "กำลังจัด · เหลือ 3 วัน", "เริ่มพรุ่งนี้", "อีก 12 วัน". */
export function countdownText(event: Pick<EventRecord, 'start' | 'end'>, today = todayInThailand()): string {
  const until = daysBetween(today, event.start);
  if (until > 1) return `อีก ${until} วัน`;
  if (until === 1) return 'เริ่มพรุ่งนี้';
  const left = daysBetween(today, event.end);
  if (left === 0) return 'วันนี้วันสุดท้าย';
  return until === 0 ? 'เริ่มวันนี้' : `กำลังจัด · เหลือ ${left} วัน`;
}

/** Plan link: starts on the event's first day (or today), two nights at most. */
export function planHref(event: EventRecord, today = todayInThailand()): string {
  const start = event.start > today ? event.start : today;
  const twoDays = addDays(start, 1);
  const params = new URLSearchParams({ province: event.provinceSlug, start, end: twoDays });
  return `/plan?${params}`;
}

export function EventCard({ event, provinceName }: { event: EventRecord; provinceName: string }) {
  const kind = KIND_LABEL[event.kind];
  const running = event.start <= todayInThailand();
  return (
    <article className="flex h-full gap-4 rounded-2xl bg-white p-4 shadow-[0_8px_20px_rgba(80,50,30,0.12)]">
      <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-orange-soft text-[28px]" aria-hidden>
        {kind.emoji}
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px]">
          <span className={`rounded-full px-2.5 py-0.5 font-semibold ${running ? 'bg-jade-soft text-jade' : 'bg-accent-soft text-accent'}`}>
            {countdownText(event)}
          </span>
          <span className="font-medium text-fg">{formatThaiRange(event.start, event.end)}</span>
        </p>
        <h3 className="mt-1.5 font-display text-[17px] font-bold leading-snug text-fg">{event.nameTh}</h3>
        <p className="mt-1 flex items-start gap-1 text-[13px] text-fg-muted">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          {[event.venue, provinceName].filter(Boolean).join(' · ')}
          {event.free === true && <span className="ml-1 font-semibold text-jade">เข้าฟรี</span>}
          {event.priceFrom && <span className="ml-1 font-semibold text-fg">เริ่ม {event.priceFrom.toLocaleString('th-TH')} บาท</span>}
        </p>
        {event.descriptionTh && (
          <p className="mt-1.5 line-clamp-2 text-[13.5px] leading-relaxed text-fg-muted">{event.descriptionTh}</p>
        )}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
          <Link href={planHref(event)} className="pill-button press px-4 py-1.5 text-[13px]">
            จัดทริปไปงานนี้
          </Link>
          <a
            href={event.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-[12px] text-accent hover:underline"
          >
            ที่มา: {event.sourceName} <ExternalLink className="h-3 w-3" aria-hidden />
          </a>
        </div>
      </div>
    </article>
  );
}

/** Compact line for the homepage panel. */
export function EventRow({ event, provinceName }: { event: EventRecord; provinceName: string }) {
  return (
    <li>
      <Link href={planHref(event)} className="group flex items-center gap-3 py-2">
        <span className="text-[20px]" aria-hidden>
          {KIND_LABEL[event.kind].emoji}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14.5px] font-medium text-fg group-hover:text-accent">{event.nameTh}</span>
          <span className="block truncate text-[12px] text-fg-muted">
            {provinceName} · {formatThaiRange(event.start, event.end)}
          </span>
        </span>
        <span className="shrink-0 text-[12px] font-semibold text-jade">{countdownText(event)}</span>
      </Link>
    </li>
  );
}

export function RecurringRow({ event, provinceName }: { event: RecurringEvent; provinceName: string }) {
  return (
    <li className="flex items-start gap-3 rounded-2xl border border-dashed border-border-strong bg-white/60 px-4 py-3">
      <span className="text-[20px]" aria-hidden>
        {KIND_LABEL[event.kind].emoji}
      </span>
      <div className="min-w-0">
        <p className="text-[14.5px] font-medium leading-snug text-fg">{event.nameTh}</p>
        <p className="mt-0.5 text-[12.5px] text-fg-muted">
          {provinceName} · มักจัดเดือน{THAI_MONTHS[event.month - 1]} · จัดมาแล้ว {event.years.length} ปี · ครั้งล่าสุด{' '}
          {formatThaiRange(event.lastStart, event.lastEnd)}
        </p>
      </div>
    </li>
  );
}
