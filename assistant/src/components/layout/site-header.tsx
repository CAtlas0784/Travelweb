'use client';

/**
 * Site header (brand + navigation) and footer.
 */

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { LogoMark } from '@/components/brand/logo-mark';
import { Hills } from '@/components/scenery/scenery';
import { cn } from '@/lib/utils';
import { STATIC_SITE } from '@/lib/site';

const NAV_ITEMS = [
  { href: '/plan', label: 'วางแผนทริป' },
  { href: '/events', label: 'งานเทศกาล' },
  { href: '/stays', label: 'ที่พัก' },
  { href: '/recommend', label: 'แนะนำให้' },
  { href: '/explore', label: 'สำรวจ' },
  { href: '/map', label: 'แผนที่' },
  { href: '/about', label: 'เกี่ยวกับ' },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  function isActive(href: string): boolean {
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header className="sticky top-0 z-50 h-[58px] border-b-2 border-white/70 bg-white/80 backdrop-blur-md">
      <div className="flex h-full items-center gap-6 px-5 sm:px-10">
        <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="SiamAtlas หน้าแรก">
          <LogoMark id="hdr" className="h-9 w-9 drop-shadow-[0_2px_3px_rgba(80,50,30,0.25)]" />
          <span className="font-display text-[22px] font-bold text-fg">
            Siam<span className="text-accent">Atlas</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="นำทางหลัก">
          {NAV_ITEMS.map(({ href, label }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'whitespace-nowrap rounded-full px-4 py-1.5 font-display text-[14.5px] font-semibold transition-colors',
                  active
                    ? 'bg-pill text-white shadow-[0_2px_0_rgba(168,52,26,0.35)]'
                    : 'text-fg-muted hover:bg-orange-soft hover:text-fg',
                )}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        <button
          className="ml-auto rounded-full p-2 text-fg-muted hover:bg-orange-soft hover:text-fg lg:hidden"
          onClick={() => setMobileOpen((open) => !open)}
          aria-label={mobileOpen ? 'ปิดเมนู' : 'เปิดเมนู'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <nav className="border-t border-border bg-white px-4 py-3 shadow-lg lg:hidden" aria-label="นำทางบนมือถือ">
          <ul className="space-y-1">
            {NAV_ITEMS.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={() => setMobileOpen(false)}
                  aria-current={isActive(href) ? 'page' : undefined}
                  className={cn(
                    'block rounded-full px-4 py-2.5 font-display text-[15px] font-semibold',
                    isActive(href)
                      ? 'bg-pill text-white'
                      : 'text-fg-muted hover:bg-orange-soft hover:text-fg',
                  )}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="relative mt-20 bg-[#2e8040] text-surface-2 sm:mt-28">
      {/* hills rise out of the footer, as in the presentation's grassy slides */}
      <Hills className="absolute inset-x-0 top-0 h-16 -translate-y-[98%] sm:h-24" />
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 sm:px-10 md:grid-cols-3">
        <div>
          <p className="font-display text-[22px] font-bold text-white">
            Siam<span className="text-orange">Atlas</span>
          </p>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-surface-2">
            บอกงบกับวันว่าง ได้ทริปทั่วไทยพร้อมที่พัก งานเทศกาล และงบรวม
            จากข้อมูลจริงที่กดดูที่มาได้
          </p>
        </div>
        <div>
          <p className="font-display text-[14px] font-bold tracking-wide text-orange-strong">แหล่งข้อมูล</p>
          <ul className="mt-3 space-y-2 text-sm text-surface-2">
            <li>การท่องเที่ยวแห่งประเทศไทย — Open Data Catalog</li>
            <li>Thailand Geography JSON (MIT)</li>
            <li>ภาพสถานที่จาก Wikimedia Commons (ให้เครดิตรายไฟล์)</li>
            <li>
              <Link href="/about" className="font-medium text-white underline underline-offset-4">
                แหล่งที่มาและข้อจำกัดฉบับเต็ม
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="font-display text-[14px] font-bold tracking-wide text-orange-strong">โครงการ</p>
          <ul className="mt-3 space-y-2 text-sm text-surface-2">
            {!STATIC_SITE && (
              <li>
                <Link href="/api/health" className="underline-offset-4 hover:text-white hover:underline">
                  สถานะระบบ
                </Link>
              </li>
            )}
            <li>
              <Link href="/regions" className="underline-offset-4 hover:text-white hover:underline">
                ที่เที่ยวตามภูมิภาค
              </Link>
            </li>
            <li>
              <Link href="/categories" className="underline-offset-4 hover:text-white hover:underline">
                ที่เที่ยวตามหมวดหมู่
              </Link>
            </li>
            <li>ข้อมูลที่ไม่รู้แสดงว่าไม่รู้ — ไม่มีการเดาค่าใด ๆ</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/25 px-4 py-4 text-center text-[11.5px] leading-relaxed text-surface-2 sm:px-6">
        แผนที่ระบุตำแหน่ง ใช้ข้อมูล © OpenStreetMap contributors · ภาพดาวเทียม Imagery © Esri, Maxar · ขอบเขตประเทศจาก Natural Earth 50m (public domain)
        <br />
        ชื่อโครงการชั่วคราว &ldquo;SiamAtlas&rdquo; · สร้างด้วย Next.js และข้อมูลเปิด · ไม่ต้องสมัครสมาชิก{!STATIC_SITE && ' · AI ใช้ช่วยเรียงแผนทริปเท่านั้น ไม่ได้แต่งข้อมูลสถานที่'}
      </div>
    </footer>
  );
}
