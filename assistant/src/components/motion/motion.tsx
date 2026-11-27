'use client';

/**
 * Motion primitives — all GPU-friendly (transform + opacity only), all
 * disabled under prefers-reduced-motion, one shared IntersectionObserver.
 *
 * RouteTransition replays a short entrance on every navigation (the "switch"
 * animation); Reveal staggers sections in as they scroll into view.
 */

import * as React from 'react';
import { usePathname } from 'next/navigation';

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/** Replays the route-entrance animation whenever the pathname changes. */
export function RouteTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div key={pathname} className="route-enter">
      {children}
    </div>
  );
}

/**
 * 2.5D pointer tilt: rotates the element toward the cursor (max ±maxDeg).
 * rAF-throttled, transform-only, disabled for touch/reduced-motion.
 * Attach the returned ref to the element you want to tilt.
 */
export function useTilt(maxDeg = 6) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const frame = React.useRef(0);
  const active = React.useRef(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    if (typeof window.matchMedia === 'function' && !window.matchMedia('(pointer: fine)').matches) return;

    const apply = (px: number, py: number) => {
      const rect = el.getBoundingClientRect();
      const nx = (px - rect.left) / rect.width - 0.5;
      const ny = (py - rect.top) / rect.height - 0.5;
      el.style.transform = `perspective(900px) rotateX(${(-ny * maxDeg).toFixed(2)}deg) rotateY(${(nx * maxDeg).toFixed(2)}deg) translateZ(0)`;
    };

    const onMove = (event: PointerEvent) => {
      if (frame.current) return;
      const { clientX, clientY } = event;
      frame.current = requestAnimationFrame(() => {
        frame.current = 0;
        if (active.current) apply(clientX, clientY);
      });
    };
    const onLeave = () => {
      active.current = false;
      if (frame.current) cancelAnimationFrame(frame.current);
      frame.current = 0;
      el.style.transform = '';
    };
    const onEnter = () => {
      active.current = true;
    };

    el.addEventListener('pointerenter', onEnter);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      el.removeEventListener('pointerenter', onEnter);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      if (frame.current) cancelAnimationFrame(frame.current);
    };
  }, [maxDeg]);

  return ref;
}
