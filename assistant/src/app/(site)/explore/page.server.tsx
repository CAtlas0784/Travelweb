import type { Metadata } from 'next';
import { ExploreView } from './view';

export const metadata: Metadata = {
  title: 'Explore places',
  description: 'Search and filter places across Thailand — attractions, food, stays, and activities.',
};

export default async function ExplorePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <ExploreView params={await searchParams} />;
}
