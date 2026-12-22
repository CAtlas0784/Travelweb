/**
 * POST /api/stays/near — stays around the visitor. The position comes in the
 * body (never the URL, so it stays out of logs and history), already rounded to
 * ~1 km by the client, and is neither stored nor logged.
 */

import { z } from 'zod';
import { getStaysNear } from '@/lib/data-sources/stays-store';
import { AppError, errorResponse } from '@/lib/errors';
import { parseJsonBody } from '@/lib/validation/schemas';

const schema = z.object({
  lat: z.number().min(5).max(21),
  lng: z.number().min(97).max(106),
  maxPrice: z.number().int().min(0).max(200_000).optional(),
});

export async function POST(request: Request): Promise<Response> {
  try {
    const body = await request.json().catch(() => {
      throw new AppError('validation', 'Body must be JSON.');
    });
    const { lat, lng, maxPrice } = parseJsonBody(schema, body);
    const query = { lat, lng, maxPrice: maxPrice || undefined, limit: 24 };
    let radiusKm = 15;
    let stays = getStaysNear({ ...query, radiusKm });
    if (stays.length < 6) {
      radiusKm = 50;
      stays = getStaysNear({ ...query, radiusKm });
    }
    return Response.json({ radiusKm, stays }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return errorResponse(error);
  }
}
