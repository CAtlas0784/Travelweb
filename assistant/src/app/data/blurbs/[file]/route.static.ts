/** /data/blurbs/<slug>.json — the short text shown for one pin on the homepage map. */

import { getAllPlaces, getPlaceBySlug } from '@/lib/data-sources/store';

export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
  return getAllPlaces()
    .filter((p) => p.latitude !== null && p.longitude !== null)
    .map((p) => ({ file: `${p.slug}.json` }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }): Promise<Response> {
  const place = getPlaceBySlug((await params).file.replace(/\.json$/, ''));
  const text = place?.wikipedia?.extract ?? place?.descriptionTh ?? place?.descriptionEn ?? '';
  // One character over the limit, so the map still knows to add "…".
  return Response.json({ descriptionTh: text.trim().slice(0, 131) });
}
