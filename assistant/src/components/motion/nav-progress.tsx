'use client';

/**
 * Instant navigation feedback. The moment an internal link (or a GET form) is
 * used, a slim orange progress bar starts and the current page dims slightly,
 * so the click never feels dead while the next page is being fetched; when the
 * route actually changes the bar completes and fades. Click handling runs in
 * the capture phase so it fires before Next's own Link handler.
 */

import * as React from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

type State = 'idle' | 'loading' | 'done';
const GIVE_UP_MS = 12_000;

function Inner() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const [state, setState] = React.useState<State>('idle');
  const stateRef = React.useRef<State>('idle');
  const timers = React.useRef<number[]>([]);

  const set = React.useCallback((next: State) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const clearTimers = React.useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  }, []);

  const finish = React.useCallback(() => {
    clearTimers();
    delete document.documentElement.dataset.navigating;
    set('done');
    timers.current.push(window.setTimeout(() => set('idle'), 650));
  }, [clearTimers, set]);

  const start = React.useCallback(() => {
    clearTimers();
    document.documentElement.dataset.navigating = 'true';
    set('loading');
    // Never leave the page dimmed if a navigation is cancelled or fails.
    timers.current.push(window.setTimeout(finish, GIVE_UP_MS));
  }, [clearTimers, finish, set]);

  // The route changed: complete the bar.
  React.useEffect(() => {
    if (stateRef.current === 'loading') finish();
  }, [pathname, search, finish]);

  React.useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!anchor || (anchor.target && anchor.target !== '_self') || anchor.hasAttribute('download')) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      start();
    };
    const onSubmit = (event: SubmitEvent) => {
      const form = event.target as HTMLFormElement | null;
      if (form && (form.method || 'get').toLowerCase() === 'get') start();
    };
    document.addEventListener('click', onClick, true);
    document.addEventListener('submit', onSubmit, true);
    return () => {
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('submit', onSubmit, true);
      clearTimers();
    };
  }, [start, clearTimers]);

  return (
    <div className="nav-progress" data-state={state} aria-hidden>
      <span />
    </div>
  );
}

export function NavProgress() {
  return (
    <React.Suspense fallback={null}>
      <Inner />
    </React.Suspense>
  );
}
