/**
 * Thailand outline as a stylized SVG map (Gold Manuscript Atlas world).
 *
 * Source: Natural Earth 50m admin-0 boundaries — public domain — committed
 * as src/data/thailand-outline.json with provenance inside the file.
 * The projection is an aspect-preserving equirectangular fit, used only for
 * the stylized folio visualization; the interactive exploration map on
 * /map still uses a real Leaflet basemap for accurate navigation.
 */

import outlineJson from '@/data/thailand-outline.json';

const OUTLINE = outlineJson as {
  name: string;
  type: 'MultiPolygon';
  coordinates: number[][][][];
};

export const THAILAND_ATTRIBUTION = 'ขอบเขตประเทศจาก Natural Earth 50m (public domain)';

const VIEW_W = 1000;
const VIEW_H = 980;

const exteriorRings: Array<Array<[number, number]>> = OUTLINE.coordinates.map(
  (polygon) => polygon[0] as Array<[number, number]>,
);

// Bounding box across every exterior ring.
let minLng = 180;
let maxLng = -180;
let minLat = 90;
let maxLat = -90;
for (const ring of exteriorRings) {
  for (const [lng, lat] of ring) {
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }
}

const PADDING = 30;
const scale = Math.min(
  (VIEW_W - PADDING * 2) / (maxLng - minLng),
  (VIEW_H - PADDING * 2) / (maxLat - minLat),
);
const offsetX = (VIEW_W - (maxLng - minLng) * scale) / 2;
const offsetY = (VIEW_H - (maxLat - minLat) * scale) / 2;

/** Projects lng/lat into the SVG viewBox (aspect preserved, north up). */
export function projectPoint(lng: number, lat: number): { x: number; y: number } {
  return {
    x: offsetX + (lng - minLng) * scale,
    y: offsetY + (maxLat - lat) * scale,
  };
}

function ringToPath(ring: Array<[number, number]>): string {
  const parts = ring.map(([lng, lat]) => {
    const p = projectPoint(lng, lat);
    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  });
  return `M${parts.join('L')}Z`;
}

/** All exterior rings as one SVG path string (stylized; holes omitted). */
export const THAILAND_PATH: string = exteriorRings.map(ringToPath).join(' ');

export const THAILAND_VIEWBOX = `0 0 ${VIEW_W} ${VIEW_H}`;

/** Rough bounds for graticule lines (kept subtle). */
export const THAILAND_BOUNDS = { minLng, maxLng, minLat, maxLat };
