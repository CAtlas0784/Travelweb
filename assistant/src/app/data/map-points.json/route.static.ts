/** /data/map-points.json — pins for the homepage map (/api/map-points in the server build). */

import { getMapPoints } from '@/lib/data-sources/store';

export const dynamic = 'force-static';

export const GET = () => Response.json({ points: getMapPoints() });
