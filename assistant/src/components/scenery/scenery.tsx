/**
 * Self-drawn scenery for the "Sunny Trail" look: sun, clouds, trees and
 * rolling grass hills. Pure SVG, no raster assets, no client JS — every
 * piece is decorative (aria-hidden) and ignores pointer events.
 */

import { cn } from '@/lib/utils';

export function Sun({ className }: { className?: string }) {
  const rays = Array.from({ length: 8 }, (_, i) => i * 45);
  return (
    <svg viewBox="-60 -60 120 120" className={cn('pointer-events-none', className)} aria-hidden>
      <g stroke="#f4a52e" strokeWidth="4" strokeLinecap="round">
        {rays.map((deg) => (
          <line key={deg} x1="0" y1="-40" x2="0" y2="-52" transform={`rotate(${deg})`} />
        ))}
      </g>
      <circle r="30" fill="#f4a52e" />
      <circle r="30" fill="url(#sun-shine)" />
      <defs>
        <radialGradient id="sun-shine" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#ffd37a" stopOpacity="0.9" />
          <stop offset="1" stopColor="#f4a52e" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  );
}

export function Cloud({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 200 70"
      className={cn('scenery-cloud pointer-events-none', className)}
      aria-hidden
    >
      <g fill="#fffdf6">
        <ellipse cx="100" cy="48" rx="88" ry="18" />
        <circle cx="62" cy="36" r="22" />
        <circle cx="100" cy="26" r="26" />
        <circle cx="138" cy="38" r="20" />
      </g>
    </svg>
  );
}

export function Tree({
  className,
  tone = 'a',
}: {
  className?: string;
  tone?: 'a' | 'b';
}) {
  const leaf = tone === 'a' ? '#3fa14b' : '#2f8f5b';
  const light = tone === 'a' ? '#5cbc55' : '#47a874';
  return (
    <svg viewBox="0 0 120 200" className={cn('pointer-events-none', className)} aria-hidden>
      <rect x="54" y="120" width="12" height="76" rx="5" fill="#8a5a3c" />
      <path d="M60 6 C26 40 10 78 14 112 C20 150 100 150 106 112 C110 78 94 40 60 6 Z" fill={leaf} />
      <path d="M60 6 C42 36 30 70 34 104 C48 96 66 70 60 6 Z" fill={light} opacity="0.7" />
    </svg>
  );
}

/** A band of layered rolling hills that sits on the bottom edge of a section. */
export function Hills({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1440 160"
      preserveAspectRatio="none"
      className={cn('pointer-events-none block w-full', className)}
      aria-hidden
    >
      <path
        d="M0 70 C180 10 340 20 520 64 C700 108 860 30 1040 40 C1220 50 1340 90 1440 60 L1440 160 L0 160 Z"
        fill="#9fdc7a"
      />
      <path
        d="M0 100 C160 60 320 70 500 104 C680 138 880 70 1060 84 C1240 98 1360 128 1440 104 L1440 160 L0 160 Z"
        fill="#6fcb4f"
      />
      <path
        d="M0 132 C200 108 380 120 560 138 C760 158 960 112 1160 124 C1300 132 1380 146 1440 138 L1440 160 L0 160 Z"
        fill="#2e8040"
      />
    </svg>
  );
}

/** Sun + clouds in the top corners of a sky section. */
export function SkyDecor({ className }: { className?: string }) {
  return (
    <div
      className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}
      aria-hidden
    >
      {/* Kept to the right half and hidden on phones, so scenery never sits
          behind the left-aligned headings and pills. */}
      <Sun className="absolute right-[6%] top-5 hidden h-24 w-24 md:block" />
      <Cloud className="scenery-cloud-slow absolute right-[24%] top-16 hidden w-44 md:block" />
      <Cloud className="scenery-cloud-slow absolute right-[40%] top-2 hidden w-32 opacity-90 lg:block" />
    </div>
  );
}
