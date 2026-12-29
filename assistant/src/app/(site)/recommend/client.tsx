'use client';

import type { ReactNode } from 'react';
import { QueryPage, firstValues } from '@/components/static/query-page';
import { loadPlaces } from '@/lib/browser-data';
import { RecommendView } from './view';

export function RecommendClient({ initial }: { initial: ReactNode }) {
  return <QueryPage initial={initial} load={loadPlaces}>{(query) => <RecommendView params={firstValues(query)} />}</QueryPage>;
}
