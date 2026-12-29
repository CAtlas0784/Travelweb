/** /data/stays.json — every stay. */

import { getAllStays } from '@/lib/data-sources/stays-store';

export const dynamic = 'force-static';

export const GET = () => Response.json({ stays: getAllStays() });
