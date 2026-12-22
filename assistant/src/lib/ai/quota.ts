/**
 * Per-visitor daily quota kept in a signed, http-only cookie: "day.count.demo.sig".
 * It holds across Vercel's separate server instances (an in-memory counter
 * would not), contains nothing personal, and cannot be edited without breaking
 * the signature. Clearing cookies resets it — the per-network limit and, above
 * all, the prepaid DeepSeek balance are the hard stops.
 */

import { createHmac, timingSafeEqual } from 'node:crypto';
import type { AiConfig } from './config';

export const QUOTA_COOKIE = 'sa_ai';

export interface Quota {
  used: number;
  demo: boolean;
}

function sign(payload: string, secret: string): string {
  return createHmac('sha256', `siamatlas-quota:${secret}`).update(payload).digest('base64url').slice(0, 24);
}

export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function readQuota(cookie: string | undefined, today: string, secret: string): Quota {
  const fresh: Quota = { used: 0, demo: false };
  const parts = cookie?.split('.') ?? [];
  if (parts.length !== 4) return fresh;
  const [day, used, demo, signature] = parts;
  if (!safeEqual(signature, sign(`${day}.${used}.${demo}`, secret)) || day !== today) return fresh;
  return { used: Number(used) || 0, demo: demo === '1' };
}

export function writeQuota(quota: Quota, today: string, secret: string): string {
  const payload = `${today}.${quota.used}.${quota.demo ? 1 : 0}`;
  return `${payload}.${sign(payload, secret)}`;
}

export function quotaLimit(quota: Quota, config: Pick<AiConfig, 'dailyPerUser' | 'demoLimit'>): number {
  return quota.demo ? Math.max(config.demoLimit, config.dailyPerUser) : config.dailyPerUser;
}
