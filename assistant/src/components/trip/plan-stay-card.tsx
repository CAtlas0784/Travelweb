import Link from 'next/link';
import { MapPin } from 'lucide-react';
import { StayLinks } from '@/components/stays/stay-card';
import { nightlyRate, roomsFor } from '@/lib/trip/budget';
import type { TripPlan } from '@/lib/trip/planner';
import { tripHref } from '@/lib/trip/request';

const baht = (n: number) => n.toLocaleString('th-TH');

export function PlanStayCard({ plan, provinceNames }: { plan: TripPlan; provinceNames: ReadonlyMap<string, string> }) {
  const { stay, trip } = plan;
  return (
    <section className="rounded-3xl bg-white p-5 shadow-[0_8px_22px_rgba(80,50,30,0.12)]" aria-label="ที่พัก">
      <h2 className="font-display text-[18px] font-bold text-fg">ที่พัก {plan.days.length - 1} คืน</h2>
      {stay ? (
        <div className="mt-2">
          <p className="font-display text-[16px] font-bold leading-snug text-fg">{stay.nameTh}</p>
          <p className="mt-0.5 flex items-center gap-1 text-[13px] text-fg-muted">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
            {[stay.typeTh, stay.districtTh, provinceNames.get(stay.provinceSlug)].filter(Boolean).join(' · ')}
          </p>
          <p className="mb-2 mt-1.5 text-[14px] text-fg">
            ราว <b>{baht(nightlyRate(stay, trip.start))} บาท</b> ต่อห้องต่อคืน × {roomsFor(trip.people)} ห้อง
          </p>
          <StayLinks stay={stay} />
        </div>
      ) : (
        <p className="mt-2 text-[14px] text-fg-muted">ไม่คิดค่าที่พักในแผนนี้</p>
      )}
      {plan.otherStays.length > 0 && (
        <div className="mt-4 border-t border-border pt-3 print:hidden">
          <p className="text-[13.5px] font-medium text-fg">{stay ? 'เปลี่ยนเป็นที่อื่นใกล้กัน' : 'เลือกที่พักใกล้แผนนี้'}</p>
          <ul className="mt-1">
            {plan.otherStays.map((other) => (
              <li key={other.id}>
                <Link
                  scroll={false}
                  prefetch={false}
                  href={tripHref({ ...trip, stay: other.id })}
                  className="flex items-baseline justify-between gap-3 py-1.5 text-[14px] text-fg hover:text-accent"
                >
                  <span className="truncate">{other.nameTh}</span>
                  <span className="shrink-0 text-[13px] font-semibold text-jade">{baht(nightlyRate(other, trip.start))} บาท</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      {stay && (
        <Link
          scroll={false}
          prefetch={false}
          href={tripHref({ ...trip, stay: '' })}
          className="mt-1 inline-block text-[13px] text-fg-muted underline underline-offset-2 hover:text-accent print:hidden"
        >
          มีที่พักแล้ว ไม่ต้องคิดค่าที่พัก
        </Link>
      )}
      <p className="mt-3 text-[12px] text-fg-muted">
        ราคาอ้างอิงจาก ททท. ไม่ใช่ราคาจองวันนี้ ช่วงปีใหม่และวันหยุดยาวมักแพงกว่านี้
      </p>
    </section>
  );
}
