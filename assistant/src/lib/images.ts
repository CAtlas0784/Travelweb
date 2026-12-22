/**
 * Picks a photo size that fits where it is shown. Wikimedia serves thumbnails
 * only in fixed widths; the snapshot stores the 960px one, which is ~230 KB —
 * far too heavy for a 42px map pin (120px is ~5 KB) and the reason pins often
 * stayed blank. URLs that are not Wikimedia thumbnails are returned unchanged.
 */

export type ThumbWidth = 120 | 250 | 330 | 500 | 960;

export function thumb(url: string, width: ThumbWidth): string {
  if (!/^https:\/\/(thumb|upload)\.wikimedia\.org\/.*\/thumb\//.test(url)) return url;
  const clean = url.split('?')[0];
  return clean.replace(/\/(\d+)px-([^/]+)$/, (match, current: string, file: string) =>
    Number(current) > width ? `/${width}px-${file}` : match,
  );
}
