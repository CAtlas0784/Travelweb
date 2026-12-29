import { getStaysNear, type NearbyStay } from '@/lib/data-sources/stays-store';
import { getNearbyPlaces, getPlaceBySlug, type NearbyPlace, type PlaceDetail } from '@/lib/data-sources/store';
import type { PlaceRecord } from '@/lib/data-sources/types';

export interface PlacePage {
  detail: PlaceDetail;
  nearby: NearbyPlace[];
  stays: NearbyStay[];
}

export function placePage(slug: string): PlacePage | null {
  const detail = getPlaceBySlug(slug);
  if (!detail) return null;
  return {
    detail,
    nearby: getNearbyPlaces(detail, 6),
    stays:
      detail.latitude !== null && detail.longitude !== null
        ? getStaysNear({ lat: detail.latitude, lng: detail.longitude, radiusKm: 20, limit: 4 })
        : [],
  };
}

/** Only what a link or a card of another place shows. */
function brief<T extends PlaceRecord>(place: T, card: boolean): T {
  return {
    ...place,
    // One character over what the card shows, so it still adds "…".
    descriptionTh: card ? (place.descriptionTh?.slice(0, 141) ?? null) : null,
    descriptionEn: null,
    categorySlugs: [],
    subdistrictNameTh: null,
    addressTh: null,
    websiteUrl: null,
    phone: null,
    openingHoursRaw: null,
    images: card ? place.images.slice(0, 1) : [],
    wikipedia: undefined,
    geoEnrichedAt: undefined,
  };
}

/**
 * The same page without the fields its view never shows. The GitHub Pages build
 * stores this data four times for each of 8,600 places, and a site there may
 * not pass 1 GB.
 */
export function slimPlacePage({ detail, nearby, stays }: PlacePage): PlacePage {
  return {
    detail: {
      ...detail,
      descriptionEn: detail.descriptionTh ? null : detail.descriptionEn,
      images: detail.images.slice(0, 3),
      geoEnrichedAt: undefined,
      districtNamesTh: [],
      related: detail.related.map((place) => brief(place, true)),
    },
    nearby: nearby.map((place) => brief(place, false)),
    stays,
  };
}
