import type { Metadata } from 'next';
import Link from 'next/link';
import {
  getActiveSources,
  getPlatformCounts,
  getRegionsWithProvinces,
  listPlaces,
} from '@/lib/data-sources/store';
import { PlaceCard } from '@/components/places/place-card';
import { HeroMapView } from '@/components/places/hero-map-view';
import { Badge } from '@/components/ui/primitives';
import { SearchIcon } from 'lucide-react';

export const metadata: Metadata = {
  title: 'SiamAtlas — แผนที่ทอง แหล่งท่องเที่ยวไทยที่ตรวจสอบแล้ว',
  description:
    'ค้นพบ 8,634 สถานที่จริงทั่ว 77 จังหวัดจากข้อมูลเปิดที่ตรวจสอบแล้ว — ทุกรายการมีแหล่งที่มาและสิทธิ์การใช้งานกำกับ',
};

/**
 * Homepage — the royal map folio. The living map is the first viewport's
 * single light; provenance is gilded into the interface. The category's
 * photo-carousel + destination-grid arrangement is refused: this dataset
 * carries no photographs, and its honest visual material is geography.
 */
export default async function HomePage() {
  let counts: ReturnType<typeof getPlatformCounts> | null = null;
  let featured: ReturnType<typeof listPlaces> | null = null;
  let recent: ReturnType<typeof listPlaces> | null = null;
  let regions: ReturnType<typeof getRegionsWithProvinces> = [];
  let sources: ReturnType<typeof getActiveSources> = [];
  let setupError: string | null = null;
  const provinceNames = new Map<string, string>();

  try {
    counts = getPlatformCounts();
    featured = listPlaces({ featured: true, pageSize: 4 });
    recent = listPlaces({ sort: 'newest', pageSize: 4 });
    regions = getRegionsWithProvinces();
    sources = getActiveSources();
    for (const region of regions) {
      for (const province of region.provinces) {
        provinceNames.set(province.slug, province.nameTh);
      }
    }
  } catch (error) {
    setupError = error instanceof Error ? error.message : 'โหลดข้อมูลไม่สำเร็จ';
  }

  return (
    <div>
      {/* ---------- First viewport: the map folio ---------- */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid w-full max-w-7xl lg:grid-cols-[minmax(420px,0.9fr)_1.1fr]">
          <div className="relative z-10 flex flex-col justify-center px-4 py-14 sm:px-6 lg:pr-10">
            <h1 className="font-display text-[42px] font-bold leading-[1.08] text-fg [text-wrap:balance] sm:text-[52px]">
              ทุกแหล่งท่องเที่ยว
              <span className="block text-accent">ตรวจสอบแล้ว เส้นทางสีทอง</span>
            </h1>
            <p className="mt-5 max-w-[46ch] text-[17px] leading-relaxed text-fg-muted">
              สถานที่จริงทั่วไทยจากข้อมูลเปิดของการท่องเที่ยวแห่งประเทศไทย — ทุกรายการมีแหล่งที่มา
              วันที่ตรวจสอบ และสิทธิ์การใช้งานกำกับไว้ ข้อความที่ไม่รู้แสดงว่าไม่รู้ ไม่เดาแทน
            </p>

            <form action="/explore" method="get" className="mt-8" role="search">
              <div className="flex items-stretch">
                <label htmlFor="home-search" className="sr-only">
                  ค้นหาสถานที่ จังหวัด หรือหมวดหมู่
                </label>
                <input
                  id="home-search"
                  name="search"
                  type="search"
                  placeholder="ค้นหาสถานที่ จังหวัด หรือหมวดหมู่…"
                  className="h-14 w-full min-w-0 rounded-l-md border border-border-strong bg-surface px-5 text-[16px] text-fg placeholder:text-fg-subtle focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                />
                <button
                  type="submit"
                  className="flex h-14 shrink-0 items-center gap-2 rounded-r-md border border-l-0 border-accent bg-accent px-6 font-display text-[16px] font-semibold text-background transition-colors hover:bg-accent-strong"
                >
                  <SearchIcon className="h-[18px] w-[18px]" aria-hidden />
                  ค้นหา
                </button>
              </div>
            </form>

            <ul className="mt-9 flex flex-wrap gap-3" aria-label="หลักการของข้อมูล">
              {[
                ['ทุกรายการ', 'มีแหล่งที่มาจริง'],
                ['Open Data', 'ใช้งานตามสิทธิ์เปิด'],
                ['ไม่รู้', 'แสดงว่าไม่รู้'],
              ].map(([head, sub]) => (
                <li
                  key={head}
                  className="flex h-[84px] w-[84px] flex-col items-center justify-center rounded-full border border-border-strong bg-surface px-2 text-center"
                >
                  <span className="font-display text-[13px] font-semibold leading-tight text-accent-strong">
                    {head}
                  </span>
                  <span className="mt-0.5 text-[10px] leading-tight text-fg-subtle">{sub}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative min-h-[420px] lg:min-h-[calc(100vh-4rem)]">
            <div className="map-plate gold-frame absolute inset-0 lg:inset-y-0 lg:right-0 lg:left-0 animate-map-in">
              <HeroMapView />
              {counts && (
                <div className="absolute left-4 top-4 z-[500] rounded-md border border-border bg-background/90 px-4 py-3">
                  <p className="font-display text-[30px] font-bold leading-none tabular-nums text-accent-strong">
                    {counts.places.toLocaleString('th-TH')}
                    <span className="ml-1.5 text-[14px] font-medium text-fg-muted">แห่ง</span>
                  </p>
                  <p className="mt-1 text-[12px] tabular-nums text-fg-muted">
                    ครอบคลุม <span className="text-fg">{counts.provinces}</span> จังหวัด · จาก{' '}
                    <span className="text-fg">{counts.sources}</span> แหล่งข้อมูลที่ตรวจแล้ว
                  </p>
                </div>
              )}
            </div>
            <span
              aria-hidden
              className="absolute right-2 top-16 hidden select-none font-display text-[26px] tracking-[0.4em] text-fg-subtle/70 xl:block"
              style={{ writingMode: 'vertical-rl' }}
            >
              สยามอัตลัษฎ์ ฉบับตรวจแล้ว
            </span>
          </div>
        </div>
      </section>

      {/* ---------- Region index: a cartographic plate, not a card grid ---------- */}
      {setupError ? (
        <section className="mx-auto w-full max-w-6xl px-6 pb-16 pt-10">
          <div className="rounded-md border border-warning/40 bg-warning-soft p-4 text-sm text-warning">
            <p className="font-semibold">ยังไม่มีข้อมูลในระบบ</p>
            <p className="mt-1 text-fg-muted">{setupError}</p>
            <p className="mt-2 text-xs text-fg-subtle">
              รัน `npm run data:refresh` เพื่อสร้าง snapshot จากแหล่งข้อมูลจริง (docs/deployment.md)
            </p>
          </div>
        </section>
      ) : (
        <>
          <section className="border-t border-border bg-surface">
            <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6">
              <h2 className="font-display text-[22px] font-semibold text-fg">ภูมิภาค — ดัชนีรายภูมิ</h2>
              <div className="mt-6 overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-border-strong text-[12px] uppercase tracking-[0.18em] text-fg-subtle">
                      <th scope="col" className="py-3 pr-4 font-medium">ภูมิภาค</th>
                      <th scope="col" className="py-3 pr-4 font-medium">จังหวัด</th>
                      <th scope="col" className="py-3 pr-4 font-medium">สถานที่</th>
                      <th scope="col" className="py-3 font-medium">จังหวัดที่มีข้อมูลมากที่สุด</th>
                    </tr>
                  </thead>
                  <tbody>
                    {regions.map((region) => {
                      const names = region.provinces
                        .slice(0, 3)
                        .map((p) => p.nameTh)
                        .join(' · ');
                      return (
                        <tr key={region.slug} className="border-b border-border/60">
                          <td className="py-3.5 pr-4">
                            <Link
                              href={`/explore?region=${region.slug}`}
                              className="font-display text-[17px] font-semibold text-fg hover:text-accent-strong"
                            >
                              {region.nameTh}
                            </Link>
                            <span className="ml-2 text-[13px] text-fg-subtle">{region.nameEn}</span>
                          </td>
                          <td className="py-3.5 pr-4 tabular-nums text-fg-muted">{region.provinces.length}</td>
                          <td className="py-3.5 pr-4 font-display text-[17px] font-semibold tabular-nums text-accent-strong">
                            {region.placeCount.toLocaleString('th-TH')}
                          </td>
                          <td className="py-3.5 text-sm text-fg-muted">{names}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-display text-[22px] font-semibold text-fg">รายการที่สมบูรณ์ที่สุด</h2>
              <Link href="/explore" className="text-sm text-accent-strong hover:underline">
                ดูทั้งหมด →
              </Link>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {featured?.places.map((place) => (
                <PlaceCard
                  key={place.id}
                  place={place}
                  provinceName={place.provinceSlug ? (provinceNames.get(place.provinceSlug) ?? null) : null}
                />
              ))}
            </div>
          </section>

          <section className="border-y border-border bg-surface">
            <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="font-display text-[22px] font-semibold text-fg">อัปเดตล่าสุดจากแหล่งข้อมูล</h2>
                <Link href="/explore?sort=newest" className="text-sm text-accent-strong hover:underline">
                  เรียงตามวันตรวจสอบ →
                </Link>
              </div>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {recent?.places.map((place) => (
                  <PlaceCard
                    key={place.id}
                    place={place}
                    provinceName={place.provinceSlug ? (provinceNames.get(place.provinceSlug) ?? null) : null}
                  />
                ))}
              </div>
            </div>
          </section>

          <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6">
            <h2 className="font-display text-[22px] font-semibold text-fg">แหล่งข้อมูลที่เชื่อมต่อ</h2>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {sources.map((source) => (
                <div key={source.slug} className="gold-frame rounded-md bg-surface p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <a
                      href={source.homepageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-display font-semibold text-fg hover:text-accent-strong"
                    >
                      {source.name}
                    </a>
                    <Badge variant="success">{source.status === 'active' ? 'เชื่อมต่อแล้ว' : 'บันทึกไว้'}</Badge>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-fg-muted">{source.notes}</p>
                  <p className="mt-2 text-xs text-fg-subtle">
                    สิทธิ์ใช้งาน: {source.license} · ความถี่การอัปเดต: {source.updateFrequency}
                  </p>
                </div>
              ))}
            </div>
            <p className="mt-5 text-sm text-fg-muted">
              ตรวจสอบที่มาของแต่ละรายการได้ทุกหน้าสถานที่ —{' '}
              <Link href="/about" className="text-accent-strong hover:underline">
                อ่านเกี่ยวกับข้อมูลและข้อจำกัด
              </Link>
            </p>
          </section>
        </>
      )}
    </div>
  );
}
