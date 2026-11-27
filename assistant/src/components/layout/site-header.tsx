'use client';

/**
 * Chart topbar: brand, navigation, and a truthful coordinates readout.
 */

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { formatDMS, THAILAND_CENTER } from '@/lib/geo/thailand';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { href: '/explore', label: 'สำรวจ' },
  { href: '/regions', label: 'ภูมิภาค' },
  { href: '/categories', label: 'หมวดหมู่' },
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
    <header className="sticky top-0 z-50 h-[58px] border-b border-border bg-background">
      <div className="flex h-full items-center gap-6 px-5 sm:px-10">
        <Link href="/" className="flex shrink-0 items-baseline" aria-label="SiamAtlas หน้าแรก">
          <span className="font-display text-[21px] font-extrabold text-fg">
            Siam<span className="text-accent">Atlas</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="นำทางหลัก">
          {NAV_ITEMS.map(({ href, label }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'rounded-sm px-3 py-1.5 text-[14.5px] transition-colors',
                  active
                    ? 'bg-accent-soft text-accent-strong'
                    : 'text-fg-muted hover:bg-surface-2 hover:text-fg',
                )}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        <span
          aria-hidden
          className="ml-auto hidden font-mono text-[11.5px] tracking-[0.08em] text-fg-subtle lg:block"
        >
          {`${formatDMS(THAILAND_CENTER.lng, 'lng')} ${formatDMS(THAILAND_CENTER.lat, 'lat')} · WGS84 · TH`}
        </span>

        <button
          className="ml-auto rounded-sm p-2 text-fg-muted hover:bg-surface-2 hover:text-fg md:ml-0 md:hidden"
          onClick={() => setMobileOpen((open) => !open)}
          aria-label={mobileOpen ? 'ปิดเมนู' : 'เปิดเมนู'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <nav className="border-t border-border bg-surface px-4 py-3 md:hidden" aria-label="นำทางบนมือถือ">
          <ul className="space-y-1">
            {NAV_ITEMS.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={() => setMobileOpen(false)}
                  aria-current={isActive(href) ? 'page' : undefined}
                  className={cn(
                    'block rounded-sm px-3 py-2.5 text-[15px]',
                    isActive(href)
                      ? 'bg-accent-soft text-accent-strong'
                      : 'text-fg-muted hover:bg-surface-2 hover:text-fg',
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
    <footer className="border-t border-border bg-background">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 sm:px-10 md:grid-cols-3">
        <div>
          <p className="font-display text-[19px] font-extrabold text-fg">
            Siam<span className="text-accent">Atlas</span>
          </p>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-fg-muted">
            แผนที่เดินทางของทั้งประเทศจากข้อมูลเปิดที่ตรวจสอบแล้ว — ทุกจุดใช้พิกัดจริง
            ทุกรายการระบุแหล่งที่มา
          </p>
        </div>
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-sky">แหล่งข้อมูล</p>
          <ul className="mt-3 space-y-2 text-sm text-fg-muted">
            <li>การท่องเที่ยวแห่งประเทศไทย — Open Data Catalog</li>
            <li>Thailand Geography JSON (MIT)</li>
            <li>
              <Link href="/about" className="text-accent hover:underline">
                แหล่งที่มาและข้อจำกัดฉบับเต็ม
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-sky">โครงการ</p>
          <ul className="mt-3 space-y-2 text-sm text-fg-muted">
            <li>
              <Link href="/api/health" className="hover:text-accent">
                สถานะระบบ
              </Link>
            </li>
            <li>ข้อมูลที่ไม่รู้แสดงว่าไม่รู้ — ไม่มีการเดาค่าใด ๆ</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border px-4 py-4 text-center text-[11px] leading-relaxed text-fg-subtle sm:px-6">
        แผนที่ระบุตำแหน่ง ใช้ข้อมูล © OpenStreetMap contributors · ภาพดาวเทียม Imagery © Esri, Maxar · ขอบเขตประเทศจาก Natural Earth 50m (public domain)
        <br />
        ชื่อโครงการชั่วคราว &ldquo;SiamAtlas&rdquo; · สร้างด้วย Next.js และข้อมูลเปิด · ไม่มีฐานข้อมูล ไม่มีบัญชีผู้ใช้ ไม่มี AI
      </div>
    </footer>
  );
}
