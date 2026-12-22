import type { Metadata } from 'next';
import Link from 'next/link';
import { NearMe } from '@/components/stays/near-me';
import { StayCard } from '@/components/stays/stay-card';
import { SkyDecor } from '@/components/scenery/scenery';
import { countStays, listStays } from '@/lib/data-sources/stays-store';
import { getProvinceList } from '@/lib/data-sources/store';

export const metadata: Metadata = {
  title: 'หาที่พักใกล้ฉัน ทั่วไทย ตามงบ',
  description: 'โรงแรม รีสอร์ท โฮมสเตย์ทั่วไทย กรองตามจังหวัดและงบต่อคืน หรือหาที่พักใกล้ตำแหน่งของคุณ พร้อมเบอร์โทร',
};

const PRICES = [500, 1000, 1500, 2500, 5000];

export default async function StaysPage({
  searchParams,
}: {
  searchParams: Promise<{ province?: string; max?: string; page?: string }>;
}) {
  const params = await searchParams;
  const provinces = [...getProvinceList()].sort((a, b) => a.nameTh.localeCompare(b.nameTh, 'th'));
  const names = new Map(provinces.map((p) => [p.slug, p.nameTh]));
  const province = params.province && names.has(params.province) ? params.province : undefined;
  const max = PRICES.includes(Number(params.max)) ? Number(params.max) : undefined;
  const filtered = Boolean(province || max);
  const result = filtered ? listStays({ provinceSlug: province, maxPrice: max, page: Number(params.page) || 1 }) : null;

  const pageHref = (page: number) => {
    const q = new URLSearchParams();
    if (province) q.set('province', province);
    if (max) q.set('max', String(max));
    q.set('page', String(page));
    return `/stays?${q}`;
  };
  const field = 'h-11 rounded-full border border-border bg-white px-4 text-[15px] text-fg';

  return (
    <div className="relative overflow-hidden">
      <SkyDecor className="opacity-80" />
      <div className="relative mx-auto w-full max-w-6xl px-4 py-10 sm:px-8">
        <h1 className="font-display text-[32px] font-bold leading-[1.5] text-fg sm:text-[38px]">หาที่พัก</h1>
        <p className="mb-6 mt-1 max-w-2xl text-[15px] leading-relaxed text-fg-muted">
          ที่พัก {countStays().toLocaleString('th-TH')} แห่งจากข้อมูล ททท. ราคาเป็นช่วงราคาอ้างอิง
          ไม่ใช่ราคาจองวันนี้ โทรหรือเปิดเว็บที่พักเพื่อเช็กห้องว่าง
        </p>
        <NearMe maxPrice={max} />

        <form action="/stays" method="get" className="mt-8 flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-[13px] font-medium text-fg">
            จังหวัด
            <select name="province" defaultValue={province ?? ''} className={field}>
              <option value="">ทุกจังหวัด</option>
              {provinces.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.nameTh}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-[13px] font-medium text-fg">
            งบต่อห้องต่อคืน
            <select name="max" defaultValue={max ?? ''} className={field}>
              <option value="">ไม่จำกัด</option>
              {PRICES.map((p) => (
                <option key={p} value={p}>
                  ไม่เกิน {p.toLocaleString('th-TH')} บาท
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="pill-button press h-11 px-6 text-[15px]">
            ค้นหา
          </button>
        </form>

        {result && (
          <section className="mt-8">
            <h2 className="font-display text-[20px] font-bold text-fg">
              {result.total > 0
                ? `พบ ${result.total.toLocaleString('th-TH')} แห่ง${province ? `ใน${names.get(province)}` : ''}`
                : 'ไม่พบที่พักตามที่เลือก ลองเพิ่มงบหรือเลือกจังหวัดใกล้เคียง'}
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {result.stays.map((stay) => (
                <StayCard key={stay.id} stay={stay} provinceName={names.get(stay.provinceSlug)} />
              ))}
            </div>
            {result.pages > 1 && (
              <nav className="mt-8 flex items-center justify-center gap-4 text-[14px]" aria-label="หน้า">
                {result.page > 1 && (
                  <Link href={pageHref(result.page - 1)} className="pill-button press px-5 py-2">
                    ก่อนหน้า
                  </Link>
                )}
                <span className="text-fg-muted">
                  หน้า {result.page} จาก {result.pages}
                </span>
                {result.page < result.pages && (
                  <Link href={pageHref(result.page + 1)} className="pill-button press px-5 py-2">
                    ถัดไป
                  </Link>
                )}
              </nav>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
