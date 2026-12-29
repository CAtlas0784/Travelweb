import { getProvinceList } from '@/lib/data-sources/store';

export { default, generateMetadata } from './page.server';

export const dynamicParams = false;

export function generateStaticParams() {
  return getProvinceList().map(({ slug }) => ({ slug }));
}
