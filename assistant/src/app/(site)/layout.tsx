import { SiteFooter, SiteHeader } from '@/components/layout/site-header';
import { RouteTransition } from '@/components/motion/motion';
import { NavProgress } from '@/components/motion/nav-progress';

/**
 * Public site layout: navbar + footer around every discovery page.
 * Account/admin sections have their own guarded layouts.
 */

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-col">
      <NavProgress />
      <SiteHeader />
      <RouteTransition>
        <main className="flex-1">{children}</main>
      </RouteTransition>
      <SiteFooter />
    </div>
  );
}
