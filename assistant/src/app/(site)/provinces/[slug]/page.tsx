import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getProvinceBySlug, listPlaces } from '@/lib/data-sources/store';
import { getRecurringEvents, getUpcomingEvents, refreshEvents } from '@/lib/data-sources/events-store';
import { EventCard, RecurringRow } from '@/components/events/event-card';
import { todayInThailand } from '@/lib/dates';
import { Card, Badge } from '@/components/ui/primitives';
import { PlaceCard } from '@/components/places/place-card';

export const revalidate = 3600;

interface ProvincePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ProvincePageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const data = getProvinceBySlug(slug);
    if (!data) return { title: 'Province not found' };
    return {
      title: `ที่เที่ยว${data.province.nameTh} งานเทศกาล และที่พัก`,
      description: `ที่เที่ยวใน${data.province.nameTh} (${data.province.nameEn}) ${data.placeCount.toLocaleString('th-TH')} แห่ง พร้อมงานที่กำลังจะมาและแผนที่`,
    };
  } catch {
    return { title: 'Province' };
  }
}

export default async function ProvincePage({ params }: ProvincePageProps) {
  const { slug } = await params;
  const data = getProvinceBySlug(slug);
  if (!data) notFound();

  const { province, region, districts, placeCount } = data;
  const listing = placeCount > 0 ? listPlaces({ provinceSlug: slug, sort: 'relevance', pageSize: 24 }) : null;
  await refreshEvents();
  const events = getUpcomingEvents({ provinceSlug: slug, limit: 6 });
  const month = Number(todayInThailand().slice(5, 7));
  const yearly = getRecurringEvents([month, (month % 12) + 1, ((month + 1) % 12) + 1], slug, 6);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <nav className="flex items-center gap-1.5 text-sm text-fg-muted" aria-label="Breadcrumb">
        <Link href="/regions" className="hover:text-accent">Regions</Link>
        {region && (
          <>
            <span>/</span>
            <Link href={`/explore?region=${region.slug}`} className="hover:text-accent">
              {region.nameTh}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-fg">{province.nameTh}</span>
      </nav>

      <header className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">{province.nameTh}</h1>
        <span className="text-lg text-fg-muted">{province.nameEn}</span>
        <Badge>{placeCount.toLocaleString('en-US')} places</Badge>
        {placeCount > 0 && (
          <Link href={`/explore?province=${province.slug}`} className="text-sm text-accent hover:underline">
            Open in explore
          </Link>
        )}
      </header>

      {(events.length > 0 || yearly.length > 0) && (
        <section className="mt-8">
          <h2 className="font-display text-[19px] font-bold text-fg">งานใน{province.nameTh}ช่วงนี้</h2>
          {events.length > 0 && (
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {events.map((event) => (
                <EventCard key={event.id} event={event} provinceName={province.nameTh} />
              ))}
            </div>
          )}
          {yearly.length > 0 && (
            <ul className="mt-4 grid gap-2 md:grid-cols-2">
              {yearly.map((event) => (
                <RecurringRow key={event.id} event={event} provinceName={province.nameTh} />
              ))}
            </ul>
          )}
        </section>
      )}

      <section className="mt-8">
        <h2 className="font-semibold">Districts ({districts.length})</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {districts.map((district) => (
            <span
              key={district.slug}
              className="rounded-md border border-border bg-surface px-2.5 py-1 text-xs text-fg-muted"
              title={district.nameEn ?? undefined}
            >
              {district.nameTh}
            </span>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="font-semibold">Places</h2>
        {listing && listing.places.length > 0 ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {listing.places.map((place) => (
              <PlaceCard key={place.id} place={place} provinceName={province.nameTh} />
            ))}
          </div>
        ) : (
          <Card className="mt-4 p-10 text-center text-sm text-fg-muted">
            No verified places recorded for this province yet. Content arrives as sources are
            refreshed — nothing is filled in artificially.
          </Card>
        )}
      </section>
    </div>
  );
}
