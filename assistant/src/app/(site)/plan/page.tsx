import type { Metadata } from 'next';
import { EventRow } from '@/components/events/event-card';
import { SkyDecor } from '@/components/scenery/scenery';
import { AiHelper, DemoUnlock } from '@/components/trip/ai-helper';
import { BudgetCard } from '@/components/trip/budget-card';
import { PlanActions, SavedPlans } from '@/components/trip/plan-actions';
import { PlanDayCard } from '@/components/trip/plan-day-card';
import { PlanMapView } from '@/components/trip/plan-map-view';
import { PlanStayCard } from '@/components/trip/plan-stay-card';
import { TripForm } from '@/components/trip/trip-form';
import { formatThaiRange, todayInThailand } from '@/lib/dates';
import { getUpcomingEvents, refreshEvents } from '@/lib/data-sources/events-store';
import { getProvinceList } from '@/lib/data-sources/store';
import { buildPlan } from '@/lib/trip/planner';
import { defaultDates, parseTrip, tripHref } from '@/lib/trip/request';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const provinceNames = new Map(getProvinceList().map((p) => [p.slug, p.nameTh]));
const provinceSlugs = new Set(provinceNames.keys());
const provincesSorted = [...getProvinceList()].sort((a, b) => a.nameTh.localeCompare(b.nameTh, 'th'));

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const trip = parseTrip(await searchParams, provinceSlugs);
  if (!trip) {
    return {
      title: 'วางแผนทริปทั่วไทยตามงบ',
      description: 'บอกจังหวัด วัน งบ และสไตล์ ได้แผนเที่ยวรายวันพร้อมที่พัก งานเทศกาลที่ตรงวัน และงบรวมในหน้าเดียว',
    };
  }
  const title = `ทริป${provinceNames.get(trip.province)} ${formatThaiRange(trip.start, trip.end)}`;
  // Shared plans are personal: good previews in chat apps, kept out of search.
  return {
    title,
    description: `แผนเที่ยวรายวันสำหรับ ${trip.people} คน พร้อมที่พักและงบรวม`,
    robots: { index: false },
    openGraph: { title, description: 'เปิดดูแผนรายวัน แผนที่ และงบรวมบน SiamAtlas' },
  };
}

export default async function PlanPage({ searchParams }: { searchParams: SearchParams }) {
  const today = todayInThailand();
  const trip = parseTrip(await searchParams, provinceSlugs, today);
  await refreshEvents();

  if (!trip) {
    return (
      <div className="relative overflow-hidden">
        <SkyDecor className="opacity-80" />
        <div className="relative mx-auto w-full max-w-6xl px-4 py-10 sm:px-8">
          <h1 className="font-display text-[30px] font-bold leading-[1.5] text-fg sm:text-[38px]">วางแผนทริปให้จบในหน้าเดียว</h1>
          <p className="mb-6 mt-1 max-w-2xl text-[16px] leading-relaxed text-fg-muted">
            บอกจังหวัด วัน งบ และสไตล์ที่ชอบ แล้วรับแผนรายวันพร้อมที่พัก งานที่ตรงวัน และงบรวม
          </p>
          <DemoUnlock />
          <TripForm provinces={provincesSorted} trip={null} dates={defaultDates(today)} today={today} />
          <SavedPlans />
          <section className="mt-10 max-w-2xl">
            <h2 className="font-display text-[20px] font-bold text-fg">หรือเริ่มจากงานที่อยากไป</h2>
            <ul className="mt-3 divide-y divide-border rounded-3xl bg-white/85 px-5 py-2">
              {getUpcomingEvents({ limit: 6, highlights: true }).map((event) => (
                <EventRow key={event.id} event={event} provinceName={provinceNames.get(event.provinceSlug) ?? ''} />
              ))}
            </ul>
          </section>
        </div>
      </div>
    );
  }

  const plan = buildPlan(trip);
  const title = `ทริป${provinceNames.get(trip.province)} ${formatThaiRange(trip.start, trip.end)}`;
  const { stay } = plan;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-8">
      <h1 className="font-display text-[28px] font-bold leading-[1.5] text-fg sm:text-[36px]">{title}</h1>
      <div className="mb-5 mt-2">
        <PlanActions href={tripHref(plan.trip)} title={title} />
      </div>
      <details className="mb-6 print:hidden">
        <summary className="inline-block cursor-pointer rounded-full bg-white/80 px-4 py-2 text-[14px] font-medium text-accent hover:bg-white">
          เปลี่ยนจังหวัด วัน งบ หรือสไตล์
        </summary>
        <div className="mt-3">
          <TripForm provinces={provincesSorted} trip={trip} dates={defaultDates(today)} today={today} />
        </div>
      </details>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px] lg:items-start">
        <div className="space-y-6">
          <div className="chart-plate isolate h-[320px] overflow-hidden rounded-3xl border-4 border-white shadow-[0_10px_26px_rgba(80,50,30,0.2)] sm:h-[380px] print:hidden">
            <PlanMapView
              days={plan.days.map((day) =>
                day.stops.map(({ place }) => ({
                  slug: place.slug,
                  name: place.nameTh,
                  lat: place.latitude as number,
                  lng: place.longitude as number,
                })),
              )}
              stay={stay && stay.lat !== null && stay.lng !== null ? { name: stay.nameTh, lat: stay.lat, lng: stay.lng } : null}
            />
          </div>
          <AiHelper
            key={tripHref(plan.trip)}
            href={tripHref(plan.trip)}
            placeNames={Object.fromEntries(plan.days.flatMap((d) => d.stops.map((s) => [s.place.slug, s.place.nameTh])))}
          />
          {plan.days.map((day, index) => (
            <PlanDayCard key={day.date} plan={plan} dayIndex={index} />
          ))}
        </div>
        <aside className="space-y-6">
          <BudgetCard budget={plan.budget} trip={plan.trip} />
          {plan.days.length > 1 && <PlanStayCard plan={plan} provinceNames={provinceNames} />}
        </aside>
      </div>
    </div>
  );
}
