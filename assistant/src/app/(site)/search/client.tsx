'use client';

import type { ReactNode } from 'react';
import { QueryPage } from '@/components/static/query-page';
import { loadPlaces } from '@/lib/browser-data';
import { SearchView } from './view';

export function SearchClient({ initial }: { initial: ReactNode }) {
  return <QueryPage initial={initial} load={loadPlaces}>{(query) => <SearchView params={query} />}</QueryPage>;
}
