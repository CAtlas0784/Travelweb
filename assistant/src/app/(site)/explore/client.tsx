'use client';

import type { ReactNode } from 'react';
import { QueryPage } from '@/components/static/query-page';
import { loadPlaces } from '@/lib/browser-data';
import { ExploreView } from './view';

export function ExploreClient({ initial }: { initial: ReactNode }) {
  return <QueryPage initial={initial} load={loadPlaces}>{(query) => <ExploreView params={query} />}</QueryPage>;
}
