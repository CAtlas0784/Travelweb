import { cn } from '@/lib/utils';

/**
 * SiamAtlas mark: a coral map pin with a sun at its centre, standing on green
 * hills under a sky tile. Same artwork as src/app/icon.svg (the favicon).
 * Gradient id is scoped per instance so several marks can share a page.
 */
export function LogoMark({ className, id = 'logo' }: { className?: string; id?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn('shrink-0', className)} aria-hidden>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7fd0fb" />
          <stop offset="1" stopColor="#d9f1ff" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${id}-sky)`} />
      <path d="M0 52 C14 44 26 44 38 50 C48 54 58 50 64 46 L64 64 L0 64 Z" fill="#6fcb4f" />
      <path
        d="M32 8C22.6 8 15.5 15 15.5 24c0 11.5 16.5 27 16.5 27s16.5-15.5 16.5-27C48.5 15 41.4 8 32 8Z"
        fill="#ee6a4b"
        stroke="#ffffff"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="24" r="8" fill="#ffffff" />
      <circle cx="32" cy="24" r="4.5" fill="#ffa010" />
    </svg>
  );
}
