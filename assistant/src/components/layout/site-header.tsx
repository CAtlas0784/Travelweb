'use client';

/**
 * Site header: top navigation for the discovery platform with responsive
 * mobile menu. No accounts in this version — every control works.
 */

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Compass, Menu, X } from 'lucide-react';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { href: '/explore', label: 'Explore' },
  { href: '/regions', label: 'Regions' },
  { href: '/categories', label: 'Categories' },
  { href: '/map', label: 'Map' },
  { href: '/about', label: 'About' },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  function isActive(href: string): boolean {
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2 font-semibold" aria-label="SiamAtlas home">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-accent/30 bg-accent-soft text-accent">
            <Compass className="h-4.5 w-4.5" />
          </span>
          <span className="hidden text-[15px] sm:block">SiamAtlas</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          {NAV_ITEMS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? 'page' : undefined}
              className={cn(
                'rounded-md px-3 py-1.5 text-sm transition-colors',
                isActive(href) ? 'bg-accent-soft text-accent' : 'text-fg-muted hover:bg-surface-3 hover:text-fg',
              )}
            >
              {label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <button
            className="rounded-md p-2 text-fg-muted hover:bg-surface-3 hover:text-fg md:hidden"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav className="border-t border-border bg-surface px-4 py-3 md:hidden" aria-label="Mobile navigation">
          <ul className="space-y-1">
            {NAV_ITEMS.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={() => setMobileOpen(false)}
                  aria-current={isActive(href) ? 'page' : undefined}
                  className={cn(
                    'block rounded-md px-3 py-2.5 text-sm',
                    isActive(href) ? 'bg-accent-soft text-accent' : 'text-fg-muted hover:bg-surface-3 hover:text-fg',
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
      <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
        <div>
          <p className="flex items-center gap-2 font-semibold">
            <span className="flex h-7 w-7 items-center justify-center rounded-md border border-accent/30 bg-accent-soft text-accent">
              <Compass className="h-4 w-4" />
            </span>
            SiamAtlas
          </p>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-fg-muted">
            Discovering Thailand&apos;s places, food, events, and guides from verified open data
            sources — with attribution, always.
          </p>
        </div>
        <div>
          <p className="text-sm font-medium">Data sources</p>
          <ul className="mt-3 space-y-2 text-sm text-fg-muted">
            <li>Tourism Authority of Thailand — Open Data Catalog (Open Data Commons)</li>
            <li>Thailand Geography JSON (MIT)</li>
            <li>
              <Link href="/about" className="hover:text-accent">
                Full attribution & limitations
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-medium">Project</p>
          <ul className="mt-3 space-y-2 text-sm text-fg-muted">
            <li>
              <Link href="/api/health" className="hover:text-accent">
                Service status
              </Link>
            </li>
            <li>Estimated or missing facts stay unknown; nothing is invented.</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border py-4 text-center text-xs text-fg-subtle">
        Working title &ldquo;SiamAtlas&rdquo; · Built with Next.js and open data · No database, no
        accounts, no AI.
      </div>
    </footer>
  );
}
