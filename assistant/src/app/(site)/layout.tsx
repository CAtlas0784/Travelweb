import { SiteFooter, SiteHeader } from '@/components/layout/site-header';

/**
 * Public site layout: navbar + footer around every discovery page.
 * Account/admin sections have their own guarded layouts.
 */

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-col">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
