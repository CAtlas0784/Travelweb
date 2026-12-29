'use client';

import * as React from 'react';
import { QueryPage, type Query } from '@/components/static/query-page';
import { loadPlacesAndStays } from '@/lib/browser-data';
import { PlanView, planTitle, tripFrom } from './view';

/** The server build puts the trip in the page title; here the browser does. */
function TitledPlan({ query }: { query: Query }) {
  const trip = tripFrom(query);
  const title = trip && planTitle(trip);
  React.useEffect(() => {
    if (!title) return;
    const before = document.title;
    document.title = `${title} · SiamAtlas`;
    return () => {
      document.title = before;
    };
  }, [title]);
  return <PlanView params={query} />;
}

export function PlanClient() {
  return <QueryPage load={loadPlacesAndStays}>{(query) => <TitledPlan query={query} />}</QueryPage>;
}
