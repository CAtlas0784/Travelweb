'use client';

import { QueryPage, firstValues } from '@/components/static/query-page';
import { EventsView } from './view';

export function EventsClient() {
  return <QueryPage>{(query) => <EventsView params={firstValues(query)} />}</QueryPage>;
}
