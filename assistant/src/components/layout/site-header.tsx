'use client';

/**
 * Site header — lacquer surface, gold wordmark, cream navigation with a
 * gold underline on the active route. No glass, no blur: solid surface.
 */

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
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
    <header className="sticky top-0 z-50 border-b border-border bg-background">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-6 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-baseline gap-2" aria-label="SiamAtlas หน้าแรก">
          <span className="font-display text-[19px] font-bold tracking-[0.22em] text-fg">
            SIAM<span className="text-accent">ATLAS</span>
          </span>
          <span className="hidden text-[11px] uppercase tracking-[0.3em] text-fg-subtle sm:block">
            ฉบับตรวจแล้ว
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
                  'rounded-sm px-3 py-2 text-[15px] transition-colors',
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

        <div className="ml-auto flex items-center gap-3">
          <span className="hidden rounded-full border border-border px-3 py-1 text-[12px] tracking-[0.14em] text-fg-subtle lg:block">
            ข้อมูลเปิด · ททท.
          </span>
          <button
            className="rounded-sm p-2 text-fg-muted hover:bg-surface-2 hover:text-fg md:hidden"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? 'ปิดเมนู' : 'เปิดเมนู'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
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
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div>
          <p className="font-display text-[17px] font-bold tracking-[0.22em] text-fg">
            SIAM<span className="text-accent">ATLAS</span>
          </p>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-fg-muted">
            แหล่งท่องเที่ยวทั่วไทยจากข้อมูลเปิดที่ตรวจสอบแล้ว — ทุกรายการมีแหล่งที่มาและสิทธิ์การใช้งานกำกับเสมอ
          </p>
        </div>
        <div>
          <p className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-accent">
            แหล่งข้อมูล
          </p>
          <ul className="mt-3 space-y-2 text-sm text-fg-muted">
            <li>การท่องเที่ยวแห่งประเทศไทย — Open Data Catalog (Open Data Commons)</li>
            <li>Thailand Geography JSON (MIT)</li>
            <li>
              <Link href="/about" className="text-accent-strong hover:underline">
                แหล่งที่มาและข้อจำกัดฉบับเต็ม
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-accent">โครงการ</p>
          <ul className="mt-3 space-y-2 text-sm text-fg-muted">
            <li>
              <Link href="/api/health" className="hover:text-accent-strong">
                สถานะระบบ
              </Link>
            </li>
            <li>ข้อความประเมินหรือไม่รู้ ระบุไว้เสมอ — ไม่มีการเดาค่า</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border px-4 py-4 text-center text-[11px] leading-relaxed text-fg-subtle sm:px-6">
        แผนที่ระบุตำแหน่ง ใช้ข้อมูล © OpenStreetMap contributors · ขอบเขตประเทศจาก Natural Earth (public domain) — ตามเงื่อนไขการอ้างอิงของผู้ให้บริการ
        <br />
        ชื่อโครงการชั่วคราว &ldquo;SiamAtlas&rdquo; · สร้างด้วย Next.js และข้อมูลเปิด · ไม่มีฐานข้อมูล ไม่มีบัญชีผู้ใช้ ไม่มี AI
      </div>
    </footer>
  );
}
