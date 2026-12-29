'use client';

import { QueryPage, firstValues } from '@/components/static/query-page';
import { MarketsView } from './view';

export function MarketsClient() {
  return <QueryPage>{(query) => <MarketsView params={firstValues(query)} />}</QueryPage>;
}
