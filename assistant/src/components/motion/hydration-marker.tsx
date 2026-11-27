'use client';

/**
 * Sets `data-hydrated` on <html> the moment React has hydrated, so
 * tests (and any future code) can tell interactive from static markup.
 * Without this, a click that lands before hydration silently does
 * nothing on slow machines.
 */

import * as React from 'react';

export function HydrationMarker() {
  React.useEffect(() => {
    document.documentElement.setAttribute('data-hydrated', '1');
  }, []);
  return null;
}
