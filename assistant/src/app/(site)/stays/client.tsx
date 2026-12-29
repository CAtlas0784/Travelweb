'use client';

import type { ReactNode } from 'react';
import { QueryPage, firstValues } from '@/components/static/query-page';
import { loadStays } from '@/lib/browser-data';
import { StaysView } from './view';

export function StaysClient({ initial }: { initial: ReactNode }) {
  return <QueryPage initial={initial} load={loadStays}>{(query) => <StaysView params={firstValues(query)} />}</QueryPage>;
}
