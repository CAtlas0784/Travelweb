import { ShoppingBag } from 'lucide-react';
import { ThemeIcon } from '@/components/ui/topic-icon';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  countPlacesWithPhotos,
  getActiveSources,
  getFeaturedPlaces,
  getPlatformCounts,
  getProvinceList,
  listPlaces,
} from '@/lib/data-sources/store';
import { getUpcomingEvents } from '@/lib/data-sources/events-store';
import { EventRow } from '@/components/events/event-card';
import { THEMES } from '@/lib/recommend';
import { PlaceCard } from '@/components/places/place-card';
import { HeroMapView } from '@/components/places/hero-map-view';
import { SkyDecor } from '@/components/scenery/scenery';
import { sitePath } from '@/lib/site';

export const metadata: Metadata = {
  title: { absolute: 'SiamAtlas วางแผนเที่ยวไทยตามงบ ครบในหน้าเดียว' },
  description:
    'บอกจังหวัด วัน และงบ ได้แผนเที่ยวรายวันพร้อมที่พัก งานเทศกาลที่ตรงวัน และงบรวม จากข้อมูลจริงทั่ว 77 จังหวัด',
};

// Events and "in N days" depend on today's date: rebuild the page hourly.
export const revalidate = 3600;

/**
 * Homepage — "Sunny Trail": a bright daytime sky with drifting clouds, a
 * friendly panel (offer, search, upcoming events) and the real data map in a
 * white-bordered frame. Grass hills carry the page down into the sources.
 */
export default async function HomePage() {
  let counts: ReturnType<typeof getPlatformCounts> | null = null;
  let recent: ReturnType<typeof listPlaces> | null = null;
  let featured: ReturnType<typeof getFeaturedPlaces> = [];
  let photoCount = 0;
  let sources: ReturnType<typeof getActiveSources> = [];
  let setupError: string | null = null;
  const provinceNames = new Map<string, string>();
  const events = getUpcomingEvents({ limit: 4, highlights: true });

  try {
    counts = getPlatformCounts();
    recent = listPlaces({ sort: 'relevance', pageSize: 8 });
    featured = getFeaturedPlaces(8, 1);
    photoCount = countPlacesWithPhotos();
    sources = getActiveSources();
    for (const province of getProvinceList()) {
      provinceNames.set(province.slug, province.nameTh);
    }
  } catch (error) {
    setupError = error instanceof Error ? error.message : 'โหลดข้อมูลไม่สำเร็จ';
  }

  return (
    <div className="flex flex-col">
      {/* ---------- sky + docked panel + framed map ---------- */}
      <section className="relative overflow-hidden">
        <SkyDecor />
        <div className="relative lg:grid lg:min-h-[calc(100vh-58px)] lg:grid-cols-[500px_1fr] lg:items-stretch">
          {/* docked panel */}
          <div className="relative z-10 flex flex-col justify-center px-6 py-10 sm:px-10 lg:py-6">
            <h1 className="rise font-display text-[36px] font-bold leading-[1.55] text-fg [text-shadow:0_2px_0_#fff,0_0_14px_rgba(255,255,255,0.7)] sm:text-[42px]">
              บอกงบกับวันว่าง
              <span className="block text-jade">ได้ทริปทั่วไทย</span>
              <span className="text-accent">ครบในหน้าเดียว</span>
            </h1>
            {counts && (
              <p className="rise rise-2 mt-4 rounded-2xl bg-white/70 p-3 text-[15px] leading-relaxed text-fg">
                <span className="font-semibold tabular-nums">
                  {counts.places.toLocaleString('th-TH')}
                </span>{' '}
                ที่เที่ยว พร้อมที่พัก งานเทศกาลที่กำลังจะมา และงบรวมที่คิดให้เสร็จ
                ทุกอย่างมาจากข้อมูลจริงที่กดดูที่มาได้
              </p>
            )}

            <div className="rise rise-3 mt-5 flex flex-wrap items-center gap-4">
              <Link href="/plan" className="pill-button press px-7 py-3 text-[18px]">
                วางแผนทริป
              </Link>
              <Link
                href="/recommend"
                className="font-display text-[15px] font-semibold text-accent underline-offset-4 hover:underline"
              >
                ยังไม่รู้จะไปไหน ให้เราแนะนำ
              </Link>
            </div>

            <form action={sitePath('/explore')} method="get" className="rise rise-3 mt-4" role="search">
              <div className="flex items-center gap-2 rounded-full border-2 border-white bg-white p-1.5 shadow-[0_8px_20px_rgba(80,50,30,0.16)]">
                <label htmlFor="home-search" className="sr-only">
                  ค้นหาสถานที่ จังหวัด หรือหมวดหมู่
                </label>
                <input
                  id="home-search"
                  name="search"
                  type="search"
                  placeholder="ค้นหา: น้ำตก, วัด, ตลาดน้ำ, ภูเก็ต…"
                  className="h-11 w-full min-w-0 rounded-full bg-transparent px-4 text-[15px] text-fg placeholder:text-fg-subtle focus:outline-none"
                />
                <button type="submit" className="pill-button press h-11 shrink-0 px-6 text-[15px]">
                  ค้นหา
                </button>
              </div>
            </form>

            {events.length > 0 && (
              <div className="rise rise-4 mt-6 rounded-3xl bg-white/85 p-4 shadow-[0_8px_22px_rgba(80,50,30,0.12)]">
                <div className="flex items-baseline justify-between">
                  <p className="font-display text-[15px] font-bold text-fg">งานที่กำลังจะมา</p>
                  <Link href="/events" className="text-[13px] font-medium text-accent hover:underline">
                    ดูทั้งหมด →
                  </Link>
                </div>
                <ul className="mt-2 divide-y divide-border">
                  {events.map((event) => (
                    <EventRow
                      key={event.id}
                      event={event}
                      provinceName={provinceNames.get(event.provinceSlug) ?? ''}
                    />
                  ))}
                </ul>
                <Link href="/events/markets" className="mt-1 flex items-center gap-1.5 border-t border-border pt-2.5 text-[14px] font-medium text-fg hover:text-accent">
                  <ShoppingBag className="h-4 w-4 shrink-0 text-accent" aria-hidden /> วันนี้มีถนนคนเดินและตลาดนัดที่ไหนบ้าง →
                </Link>
              </div>
            )}
          </div>

          {/* real data map, framed like a photo */}
          <div className="chart-plate relative mx-4 mb-6 h-[440px] overflow-hidden rounded-3xl border-4 border-white shadow-[0_14px_34px_rgba(80,50,30,0.24)] sm:mx-8 lg:my-5 lg:ml-0 lg:mr-5 lg:h-auto">
            <HeroMapView />
          </div>
        </div>
      </section>

      {/* ---------- data footline ---------- */}
      {setupError ? (
        <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-10">
          <div className="rounded-2xl border border-danger/40 bg-danger-soft p-4 text-sm text-danger">
            <p className="font-semibold">ยังไม่มีข้อมูลในระบบ</p>
            <p className="mt-1 text-fg-muted">{setupError}</p>
            <p className="mt-2 text-xs text-fg-subtle">
              รัน `npm run data:refresh` เพื่อสร้าง snapshot จากแหล่งข้อมูลจริง (docs/deployment.md)
            </p>
          </div>
        </section>
      ) : (
        counts && (
          <div className="mx-4 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-3xl bg-white/85 px-6 py-3.5 text-[13.5px] text-fg-muted shadow-[0_8px_22px_rgba(80,50,30,0.1)] sm:mx-10">
            <Stat value={counts.places} label="สถานที่จริง" />
            <Stat value={counts.provinces} label="จังหวัด" />
            <Stat value={counts.categories} label="หมวดหมู่" />
            <Stat value={counts.sources} label="แหล่งข้อมูล (ททท. Open Data · Natural Earth)" />
            <span className="ml-auto hidden font-mono text-[11px] text-fg-muted md:block">
              © OpenStreetMap contributors · Natural Earth 50m (public domain)
            </span>
          </div>
        )
      )}

      {/* ---------- pick a style: themes lead straight to recommendations ---------- */}
      {!setupError && (
        <section className="mx-auto w-full max-w-7xl px-4 pt-14 sm:px-10">
          <h2 className="pill-heading text-[21px]">อยากไปแบบไหน เลือกได้เลย</h2>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {THEMES.slice(0, 6).map((theme) => (
              <Link
                key={theme.id}
                href={`/recommend?q=${encodeURIComponent(theme.words[0])}`}
                className="press flex flex-col items-center gap-1 rounded-3xl bg-white px-3 py-5 text-center shadow-[0_8px_20px_rgba(80,50,30,0.12)] hover:bg-orange-soft"
              >
                <span className="mb-1 grid h-14 w-14 place-items-center rounded-2xl bg-orange-soft text-accent">
                  <ThemeIcon id={theme.id} className="h-7 w-7" />
                </span>
                <span className="font-display text-[14.5px] font-bold text-fg">{theme.label}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ---------- recommended places (real photo + full description) ---------- */}
      {!setupError && (featured.length > 0 || (recent && recent.places.length > 0)) && (
        <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="pill-heading text-[21px]">
                {featured.length > 0 ? 'สถานที่แนะนำ มีรูปจริงและข้อมูลครบ' : 'สถานที่ข้อมูลครบที่สุด'}
              </h2>
              {photoCount > 0 && (
                <p className="mt-2 text-sm text-fg-muted">
                  ตอนนี้มีรูปจริงแล้ว {photoCount.toLocaleString('th-TH')} แห่ง และเพิ่มขึ้นเรื่อย ๆ
                </p>
              )}
            </div>
            <Link href="/recommend" className="pill-button press px-5 py-2 text-sm">
              ให้เราเลือกให้ →
            </Link>
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {(featured.length > 0 ? featured : (recent?.places ?? [])).map((place) => (
              <PlaceCard
                key={place.id}
                place={place}
                provinceName={place.provinceSlug ? (provinceNames.get(place.provinceSlug) ?? null) : null}
              />
            ))}
          </div>
        </section>
      )}

      {/* ---------- sources: kraft-paper notes on the grass ---------- */}
      {!setupError && (
        <section className="relative mt-6">
          <div>
            <div className="mx-auto w-full max-w-7xl px-4 pb-8 pt-2 sm:px-10">
              <div className="kraft rounded-3xl p-6 sm:p-8">
                <h2 className="pill-heading text-[21px]">แหล่งข้อมูลที่เชื่อมต่อ</h2>
                <div className="mt-6 grid gap-5 md:grid-cols-2">
                  {sources.map((source) => (
                    <div
                      key={source.slug}
                      className="rounded-2xl bg-white p-5 shadow-[0_6px_16px_rgba(80,50,30,0.14)]"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <a
                          href={source.homepageUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-display font-bold text-fg hover:text-accent"
                        >
                          {source.name}
                        </a>
                        <span className="rounded-full bg-jade-soft px-2.5 py-0.5 text-[11.5px] font-medium text-jade">
                          {source.status === 'active' ? 'เชื่อมต่อแล้ว' : 'บันทึกไว้'}
                        </span>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-fg-muted">{source.notes}</p>
                      <p className="mt-2 text-xs text-fg-subtle">
                        สิทธิ์ใช้งาน: {source.license} · ความถี่การอัปเดต: {source.updateFrequency}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <span>
      <b className="font-display text-[17px] font-bold tabular-nums text-accent">
        {value.toLocaleString('th-TH')}
      </b>{' '}
      {label}
    </span>
  );
}
