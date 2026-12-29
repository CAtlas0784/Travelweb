/** /data/places.json — the places, trimmed to what the browser needs. */

import { getBrowserSnapshot } from '@/lib/data-sources/store';

export const dynamic = 'force-static';

export const GET = () => Response.json(getBrowserSnapshot());
