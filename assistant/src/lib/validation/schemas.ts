/**
 * Zod validation schemas for request inputs.
 * All API inputs are validated server-side; the browser is never trusted.
 */

import { z } from 'zod';
import { AppError } from '@/lib/errors';

export const placeListQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  province: z.string().trim().max(80).optional(),
  region: z.string().trim().max(80).optional(),
  category: z.string().trim().max(80).optional(),
  sort: z.enum(['relevance', 'newest', 'name']).default('relevance'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(48).default(12),
});

export type PlaceListQuery = z.infer<typeof placeListQuerySchema>;

export const slugParamSchema = z.string().trim().min(1).max(120);

/** Parses and throws a structured AppError on invalid payloads. */
export function parseJsonBody<T extends z.ZodTypeAny>(schema: T, body: unknown): z.infer<T> {
  const result = schema.safeParse(body);
  if (!result.success) {
    const first = result.error.issues[0];
    const message = first
      ? `${first.path.join('.') || 'payload'}: ${first.message}`
      : 'Invalid request payload.';
    throw new AppError('validation', message, result.error.flatten());
  }
  return result.data;
}

export function parseSearchParams<T extends z.ZodTypeAny>(
  schema: T,
  params: URLSearchParams | Record<string, string | string[] | undefined>,
): z.infer<T> {
  const plain: Record<string, string | undefined> = {};
  if (params instanceof URLSearchParams) {
    for (const [key, value] of params.entries()) plain[key] = value;
  } else {
    for (const [key, value] of Object.entries(params)) {
      plain[key] = Array.isArray(value) ? value[0] : value;
    }
  }
  return parseJsonBody(schema, plain);
}
