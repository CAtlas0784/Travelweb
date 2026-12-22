import {
  Castle,
  FerrisWheel,
  Flower,
  Amphora,
  House,
  Leaf,
  Medal,
  Mountain,
  Music,
  Palette,
  PartyPopper,
  ShoppingBag,
  Soup,
  Tent,
  Ticket,
  TreePalm,
  Trees,
  Waves,
  type LucideProps,
} from 'lucide-react';
import type { ComponentType } from 'react';
import type { EventKind } from '@/lib/data-sources/types';

/** A chedi, drawn on Lucide's grid: the icon set has no Thai temple. */
function Chedi({ size = 24, strokeWidth = 2, ...props }: LucideProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
      ref={undefined}
    >
      <path d="M12 2v5" />
      <path d="M10.5 7h3" />
      <path d="M10.5 7c0 4-3.5 4.5-3.5 9h10c0-4.5-3.5-5-3.5-9" />
      <path d="M5 16h14v3H5z" />
      <path d="M3 22v-3h18v3z" />
    </svg>
  );
}

const EVENT_ICONS: Record<EventKind, ComponentType<LucideProps>> = {
  countdown: PartyPopper,
  festival: Tent,
  flower: Flower,
  food: Soup,
  music: Music,
  sport: Medal,
  art: Palette,
  other: Ticket,
};

const THEME_ICONS: Record<string, ComponentType<LucideProps>> = {
  sea: TreePalm,
  mountain: Mountain,
  waterfall: Waves,
  temple: Chedi,
  history: Castle,
  museum: Amphora,
  market: ShoppingBag,
  family: FerrisWheel,
  nature: Trees,
  flowers: Flower,
  wellness: Leaf,
  community: House,
};

export function EventIcon({ kind, className = 'h-4 w-4' }: { kind: EventKind; className?: string }) {
  const Icon = EVENT_ICONS[kind];
  return <Icon className={`shrink-0 ${className}`} aria-hidden />;
}

export function ThemeIcon({ id, className = 'h-4 w-4' }: { id: string; className?: string }) {
  const Icon = THEME_ICONS[id] ?? Ticket;
  return <Icon className={`shrink-0 ${className}`} aria-hidden />;
}
