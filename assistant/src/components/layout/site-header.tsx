'use client';

/**
 * Site header: top navigation for the discovery platform with responsive
 * mobile menu and auth-aware user dropdown.
 */

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Compass, Heart, FolderOpen, LogOut, Menu, Settings, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/providers/auth-provider';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { href: '/explore', label: 'Explore' },
  { href: '/regions', label: 'Regions' },
  { href: '/map', label: 'Map' },
  { href: '/events', label: 'Events' },
  { href: '/guides', label: 'Guides' },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);

  function isActive(href: string): boolean {
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  async function handleSignOut() {
    setSigningOut(true);
    await signOut();
    router.push('/');
    router.refresh();
  }

  const displayName = user?.user_metadata?.display_name ?? user?.email?.split('@')[0] ?? 'Account';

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
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent transition-transform hover:scale-105"
                  aria-label="Account menu"
                >
                  {displayName.charAt(0).toUpperCase()}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <div className="px-2.5 py-2">
                  <p className="truncate text-sm font-medium">{displayName}</p>
                  <p className="truncate text-xs text-fg-subtle">{user.email}</p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/account/favorites">
                    <Heart className="h-4 w-4" /> Favorites
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/account/collections">
                    <FolderOpen className="h-4 w-4" /> Collections
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/account/settings">
                    <Settings className="h-4 w-4" /> Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="danger" onClick={handleSignOut} disabled={signingOut}>
                  <LogOut className="h-4 w-4" /> {signingOut ? 'Signing out…' : 'Sign out'}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/login">Sign in</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/register">Create account</Link>
              </Button>
            </>
          )}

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
            <li>Open Government Data of Thailand — data.go.th (Open Data Commons)</li>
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
            <li>Estimated content is always labeled; unverified facts stay unknown.</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border py-4 text-center text-xs text-fg-subtle">
        Working title &ldquo;SiamAtlas&rdquo; · Built with Next.js, Supabase PostgreSQL, and open data.
      </div>
    </footer>
  );
}
