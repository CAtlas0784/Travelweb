import type { Metadata } from 'next';
import { SearchView } from './view';

export const metadata: Metadata = {
  title: 'Search',
  description: 'Search verified places across Thailand by keyword.',
};

export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <SearchView params={await searchParams} />;
}
