import { getAllPlaceSlugs } from '@/lib/data-sources/store';

export { default, generateMetadata } from './page.server';

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllPlaceSlugs().map((slug) => ({ slug }));
}
