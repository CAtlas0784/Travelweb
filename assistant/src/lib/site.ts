/** True in the GitHub Pages build: plain files, no server behind them. */
export const STATIC_SITE = process.env.NEXT_PUBLIC_STATIC_SITE === '1';
/** "/Travelweb" on GitHub Pages; empty when the site sits at the domain root. */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://siamatlas.vercel.app';

/**
 * Path for a plain <form>, <a> or fetch(). Next's <Link> and router add the base
 * path and the trailing slash of the static build by themselves; these do not.
 */
export function sitePath(href: string): string {
  if (!STATIC_SITE || !href.startsWith('/')) return href;
  const [path, query] = href.split('?');
  const isPage = !path.endsWith('/') && !path.split('/').pop()?.includes('.');
  return `${BASE_PATH}${path}${isPage ? '/' : ''}${query === undefined ? '' : `?${query}`}`;
}
