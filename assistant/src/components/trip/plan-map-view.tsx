'use client';

import nextDynamic from 'next/dynamic';
import type { PlanMapProps } from './plan-map';

const PlanMap = nextDynamic(() => import('./plan-map').then((m) => ({ default: m.PlanMap })), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-surface-2" aria-label="กำลังโหลดแผนที่" />,
});

export function PlanMapView(props: PlanMapProps) {
  return <PlanMap {...props} />;
}
