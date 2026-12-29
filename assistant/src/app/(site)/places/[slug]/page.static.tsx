import { notFound } from 'next/navigation';
import { getAllPlaceSlugs } from '@/lib/data-sources/store';
import { PlaceClient } from './client';
import { placePage, slimPlacePage } from './data';

export { generateMetadata } from './page.server';

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllPlaceSlugs().map((slug) => ({ slug }));
}

export default async function PlacePage({ params }: { params: Promise<{ slug: string }> }) {
  const page = placePage((await params).slug);
  if (!page) notFound();
  return <PlaceClient {...slimPlacePage(page)} />;
}
