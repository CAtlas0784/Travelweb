/**
 * Basemap tile sources + attribution strings (single source of truth).
 *
 * Esri World Imagery: free to use WITH attribution for non-commercial
 * applications, no API key — verified 2026-11-28; documented in
 * docs/data-sources.md. OSM standard tiles: ODbL/CC-BY-SA attribution.
 */

export const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

export const ESRI_IMAGERY_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
export const ESRI_ATTRIBUTION =
  'Imagery &copy; Esri, Maxar, Earthstar Geographics · &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
