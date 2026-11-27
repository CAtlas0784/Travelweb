import type { Metadata } from 'next';
import Link from 'next/link';
import {
  getActiveSources,
  getPlatformCounts,
  getTopProvinces,
  listPlaces,
} from '@/lib/data-sources/store';
import { PlaceCard } from '@/components/places/place-card';
import { HeroMapView } from '@/components/places/hero-map-view';

export const metadata: Metadata = {
  title: 'SiamAtlas — แผนที่เดินทางทั่วไทย ตรวจแล้วทุกรายการ',
  description:
    'แผนที่เดินทางของทั้งประเทศ — 8,634 สถานที่จริงจากข้อมูลเปิด ททท. ทุกจุดใช้พิกัดจริง ระบุแหล่งที่มา วันตรวจสอบ และสิทธิ์การใช้งาน',
};

/**
 * Homepage — the Chart of Siam: a full-viewport working chart with a docked
 * control panel (offer, search, atlas-index of provinces) and a ruled data
 * footline. No hero-card template: the chart is the structure.
 */
export default async function HomePage() {
  let counts: ReturnType<typeof getPlatformCounts> | null = null;
  let recent: ReturnType<typeof listPlaces> | null = null;
  let topProvinces: ReturnType<typeof getTopProvinces> = [];
  let sources: ReturnType<typeof getActiveSources> = [];
  let setupError: string | null = null;
  const provinceNames = new Map<string, string>();

  try {
    counts = getPlatformCounts();
    recent = listPlaces({ sort: 'newest', pageSize: 4 });
    topProvinces = getTopProvinces(5);
    sources = getActiveSources();
    for (const province of topProvinces) {
      provinceNames.set(province.slug, province.nameTh);
    }
  } catch (error) {
    setupError = error instanceof Error ? error.message : 'โหลดข้อมูลไม่สำเร็จ';
  }

  return (
    <div className="flex flex-col">
      {/* ---------- Chart + docked panel ---------- */}
      <section className="relative">
        <div className="chart-plate relative min-h-[540px] lg:h-[calc(100vh-58px)]">
          <div className="absolute inset-0 lg:left-[520px]">
            <HeroMapView />
          </div>

          {/* docked control panel */}
          <div className="relative z-10 flex flex-col justify-center border-b border-border bg-surface/95 px-6 py-10 sm:px-10 lg:absolute lg:inset-y-0 lg:left-0 lg:w-[520px] lg:border-b-0 lg:border-r lg:px-12 lg:py-0">
            <h1 className="rise font-display text-[38px] font-bold leading-[1.16] text-fg sm:text-[44px]">
              แผนที่เดินทาง
              <span className="block text-jade">ของทั้งประเทศ</span>
              ตรวจแล้ว<span className="text-accent">ทุกรายการ</span>
            </h1>
            {counts && (
              <p className="mt-4 text-[15px] leading-relaxed text-fg-muted">
                <span className="font-semibold tabular-nums text-fg">
                  {counts.places.toLocaleString('th-TH')}
                </span>{' '}
                สถานที่จริงจากข้อมูลเปิด ททท. — ทุกจุดบนแผนที่ใช้พิกัดจริงจากบันทึกต้นทาง
                ระบุแหล่งที่มา วันตรวจสอบ และสิทธิ์การใช้งาน
              </p>
            )}

            <form action="/explore" method="get" className="rise rise-2 mt-6" role="search">
              <div className="flex items-stretch">
                <label htmlFor="home-search" className="sr-only">
                  ค้นหาสถานที่ จังหวัด หรือหมวดหมู่
                </label>
                <input
                  id="home-search"
                  name="search"
                  type="search"
                  placeholder="ค้นหา: น้ำตก, วัด, ตลาดน้ำ, ภูเก็ต…"
                  className="h-12 w-full min-w-0 rounded-l-md border border-border bg-fg px-4 text-[15px] font-normal text-[#16264f] placeholder:text-fg-subtle focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                />
                <button
                  type="submit"
                  className="h-12 shrink-0 rounded-r-md bg-accent px-6 font-display text-[15px] font-bold text-[#16264f] transition-colors hover:bg-accent-strong"
                >
                  ค้นหา
                </button>
              </div>
            </form>

            {topProvinces.length > 0 && (
              <div className="rise rise-3 mt-7 hidden lg:block">
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-sky">
                  ดัชนีจังหวัดที่มีรายการมากที่สุด
                </p>
                <ul className="mt-1">
                  {topProvinces.map((row, index) => (
                    <li
                      key={row.slug}
                      className="flex items-baseline gap-3 border-b border-border/60 py-2.5 text-[14.5px]"
                    >
                      <span className="w-7 font-mono text-[12px] font-bold text-accent">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <Link href={`/provinces/${row.slug}`} className="font-medium text-fg hover:text-accent-strong">
                        {row.nameTh}
                      </Link>
                      <span className="dots-leader min-w-[24px] flex-1" />
                      <span className="font-mono text-[13px] font-bold tabular-nums text-jade">
                        {row.count.toLocaleString('th-TH')}
                      </span>
                      <span className="text-[11px] text-fg-subtle">{row.regionName}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ---------- ruled data footline ---------- */}
      {setupError ? (
        <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-10">
          <div className="rounded-md border border-danger/40 bg-danger-soft p-4 text-sm text-danger">
            <p className="font-semibold">ยังไม่มีข้อมูลในระบบ</p>
            <p className="mt-1 text-fg-muted">{setupError}</p>
            <p className="mt-2 text-xs text-fg-subtle">
              รัน `npm run data:refresh` เพื่อสร้าง snapshot จากแหล่งข้อมูลจริง (docs/deployment.md)
            </p>
          </div>
        </section>
      ) : (
        counts && (
          <div className="flex flex-wrap items-center gap-x-8 gap-y-2 border-y border-border bg-background px-5 py-3.5 text-[13px] text-fg-muted sm:px-10">
            <span>
              <b className="font-display text-[16px] font-extrabold tabular-nums text-accent">
                {counts.places.toLocaleString('th-TH')}
              </b>{' '}
              สถานที่จริง
            </span>
            <span aria-hidden className="text-border-strong">|</span>
            <span>
              <b className="font-display text-[16px] font-extrabold tabular-nums text-accent">
                {counts.provinces.toLocaleString('th-TH')}
              </b>{' '}
              จังหวัด
            </span>
            <span aria-hidden className="text-border-strong">|</span>
            <span>
              <b className="font-display text-[16px] font-extrabold tabular-nums text-accent">
                {counts.categories.toLocaleString('th-TH')}
              </b>{' '}
              หมวดหมู่
            </span>
            <span aria-hidden className="text-border-strong">|</span>
            <span>
              <b className="font-display text-[16px] font-extrabold tabular-nums text-accent">
                {counts.sources.toLocaleString('th-TH')}
              </b>{' '}
              แหล่งข้อมูล (ททท. Open Data · Natural Earth)
            </span>
            <span className="ml-auto hidden font-mono text-[11px] text-fg-subtle md:block">
              © OpenStreetMap contributors · Natural Earth 50m (public domain)
            </span>
          </div>
        )
      )}

      {/* ---------- most complete records ---------- */}
      {!setupError && recent && recent.places.length > 0 && (
        <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-10">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-[21px] font-semibold text-fg">อัปเดตล่าสุดจากแหล่งข้อมูล</h2>
            <Link href="/explore?sort=newest" className="text-sm text-accent hover:underline">
              เรียงตามวันตรวจสอบ →
            </Link>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {recent.places.map((place) => (
              <PlaceCard
                key={place.id}
                place={place}
                provinceName={place.provinceSlug ? (provinceNames.get(place.provinceSlug) ?? null) : null}
              />
            ))}
          </div>
        </section>
      )}

      {/* ---------- sources ---------- */}
      {!setupError && (
        <section className="border-t border-border bg-surface">
          <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-10">
            <h2 className="font-display text-[21px] font-semibold text-fg">แหล่งข้อมูลที่เชื่อมต่อ</h2>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {sources.map((source) => (
                <div key={source.slug} className="chart-frame rounded-md bg-surface-2 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <a
                      href={source.homepageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-display font-semibold text-fg hover:text-accent"
                    >
                      {source.name}
                    </a>
                    <span className="rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] text-jade">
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
        </section>
      )}
    </div>
  );
}
