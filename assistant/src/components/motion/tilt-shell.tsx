'use client';

/**
 * Client wrapper that applies 2.5D pointer tilt to its children.
 * Exists so server components (place cards, plates) can use the tilt hook.
 */

import * as React from 'react';
import { useTilt } from './motion';

export function TiltShell({
  children,
  className,
  maxDeg = 6,
}: {
  children: React.ReactNode;
  className?: string;
  maxDeg?: number;
}) {
  const ref = useTilt(maxDeg);
  return (
    <div ref={ref} className={`tilt ${className ?? ''}`}>
      {children}
    </div>
  );
}
