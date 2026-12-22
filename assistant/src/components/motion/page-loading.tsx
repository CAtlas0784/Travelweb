import { LogoMark } from '@/components/brand/logo-mark';
import { PlaceCardSkeleton } from '@/components/places/place-card';

/**
 * Shown the instant a page inside the site layout is navigated to, while the
 * real page is still being prepared: the logo hops, the heading pill breathes
 * and polaroid placeholders shimmer, so the click always gets a visible answer.
 * Not used on [slug] routes: streaming a loading state would turn their 404s
 * into 200s, so those rely on the progress bar (nav-progress.tsx) alone.
 */
export function PageLoading() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-10" role="status" aria-live="polite">
      <div className="flex items-center gap-3">
        <LogoMark id="loading" className="logo-hop h-10 w-10" />
        <span className="pill-heading skeleton-breathe text-[19px]">กำลังพาไปที่เที่ยว…</span>
      </div>
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="rise" style={{ animationDelay: `${i * 70}ms` }}>
            <PlaceCardSkeleton />
          </div>
        ))}
      </div>
      <span className="sr-only">กำลังโหลด</span>
    </div>
  );
}
