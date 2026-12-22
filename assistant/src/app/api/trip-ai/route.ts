/**
 * /api/trip-ai — the AI trip helper.
 *   GET               → is it on, and how many requests are left today
 *   POST {demo}       → presentation code: raises this browser's limit for the day
 *   POST {query,note} → rearranged plan for the trip in `query` (a /plan URL query)
 *
 * Checks run cheapest first; only the last step costs money:
 * input → off-topic rules → repeat of a recent request → quota → DeepSeek.
 * Requests are logged as token counts only, never the visitor's text.
 */

import { cookies } from 'next/headers';
import { z } from 'zod';
import { aiConfig, type AiConfig } from '@/lib/ai/config';
import { AiError, askForJson, costUsd } from '@/lib/ai/deepseek';
import { QUOTA_COOKIE, quotaLimit, readQuota, safeEqual, writeQuota, type Quota } from '@/lib/ai/quota';
import { checkNote, NOTE_MAX } from '@/lib/ai/topic-guard';
import { buildQuestion, MAX_OUTPUT_TOKENS, readAnswer, SYSTEM_PROMPT } from '@/lib/ai/trip-assistant';
import { todayInThailand } from '@/lib/dates';
import { getProvinceList } from '@/lib/data-sources/store';
import { AppError, errorResponse } from '@/lib/errors';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { buildPlan } from '@/lib/trip/planner';
import { parseTrip, tripHref } from '@/lib/trip/request';

export const maxDuration = 40;

const askSchema = z.object({ query: z.string().max(6000), note: z.string().max(1000).default('') });
const demoSchema = z.object({ demo: z.string().min(1).max(100) });
const provinceSlugs = new Set(getProvinceList().map((p) => p.slug));

interface Answer {
  href: string;
  summary: string;
  why: Record<string, string>;
}
const recent = new Map<string, { at: number; answer: Answer }>();
const RECENT_MS = 60 * 60_000;

const OFF_TOPIC = 'ผมช่วยได้เฉพาะเรื่องจัดทริปนี้ ลองบอกเช่น "ขอที่เที่ยวริมน้ำ" หรือ "อยากเดินน้อยลง"';

function remember(key: string, answer: Answer): void {
  recent.set(key, { at: Date.now(), answer });
  if (recent.size > 300) recent.delete(recent.keys().next().value as string);
}

async function currentQuota(config: AiConfig, today: string): Promise<Quota> {
  return readQuota((await cookies()).get(QUOTA_COOKIE)?.value, today, config.apiKey);
}

async function saveQuota(quota: Quota, config: AiConfig, today: string): Promise<void> {
  (await cookies()).set(QUOTA_COOKIE, writeQuota(quota, today, config.apiKey), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/api/trip-ai',
    maxAge: 86_400,
  });
}

const left = (quota: Quota, config: AiConfig) => Math.max(0, quotaLimit(quota, config) - quota.used);
const clientIp = (request: Request) => request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';

export async function GET(): Promise<Response> {
  const config = aiConfig();
  if (!config.enabled) return Response.json({ enabled: false, left: 0 }, { headers: { 'Cache-Control': 'no-store' } });
  const quota = await currentQuota(config, todayInThailand());
  return Response.json({ enabled: true, left: left(quota, config) }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: Request): Promise<Response> {
  try {
    const config = aiConfig();
    if (!config.enabled) return Response.json({ status: 'unavailable', message: 'ตอนนี้ปิดผู้ช่วย AI อยู่ แผนด้านล่างใช้ได้ตามปกติ' });
    const today = todayInThailand();
    const body: unknown = await request.json().catch(() => null);

    const demo = demoSchema.safeParse(body);
    if (demo.success) {
      // Slow down guessing: ten tries per network per hour.
      const allowed = checkRateLimit(`ai-demo:${clientIp(request)}`, 10, 3_600_000).allowed;
      if (!allowed || !config.demoCode || !safeEqual(demo.data.demo, config.demoCode)) {
        return Response.json({ status: 'bad_code' }, { status: 403 });
      }
      const quota = { ...(await currentQuota(config, today)), demo: true };
      await saveQuota(quota, config, today);
      return Response.json({ status: 'demo', left: left(quota, config) });
    }

    const input = askSchema.safeParse(body);
    if (!input.success) throw new AppError('validation', 'Expected {query, note}.');
    const trip = parseTrip(Object.fromEntries(new URLSearchParams(input.data.query)), provinceSlugs, today);
    if (!trip) throw new AppError('validation', 'Unknown trip.');
    const quota = await currentQuota(config, today);

    const check = checkNote(input.data.note);
    if (!check.ok) {
      const message = check.reason === 'too_long' ? `พิมพ์ได้ไม่เกิน ${NOTE_MAX} ตัวอักษร` : OFF_TOPIC;
      return Response.json({ status: check.reason, message, left: left(quota, config) });
    }

    const plan = buildPlan(trip);
    const key = `${tripHref(plan.trip)}\n${check.note}`;
    const hit = recent.get(key);
    if (hit && Date.now() - hit.at < RECENT_MS) {
      return Response.json({ status: 'ok', ...hit.answer, left: left(quota, config) });
    }

    if (left(quota, config) === 0 || !checkRateLimit(`ai:${clientIp(request)}`, config.hourlyPerIp, 3_600_000).allowed) {
      return Response.json({
        status: 'quota',
        message: 'วันนี้ใช้ผู้ช่วย AI ครบแล้ว ยังเปลี่ยนหรือเอาสถานที่ออกเองได้ตามปกติ',
        left: 0,
      });
    }

    const question = buildQuestion(plan, check.note);
    try {
      const { json, usage } = await askForJson({
        apiKey: config.apiKey,
        system: SYSTEM_PROMPT,
        user: question.user,
        maxTokens: MAX_OUTPUT_TOKENS,
      });
      quota.used += 1;
      await saveQuota(quota, config, today);
      console.log(
        `[trip-ai] cached=${usage.cachedInput} fresh=${usage.freshInput} out=${usage.output} usd=${costUsd(usage).toFixed(6)}`,
      );
      const answer = readAnswer(json, question, plan);
      if (!answer) throw new AiError('bad_reply');
      if (answer.kind === 'off_topic') return Response.json({ status: 'off_topic', message: OFF_TOPIC, left: left(quota, config) });
      const result: Answer = { href: answer.href, summary: answer.summary, why: answer.why };
      remember(key, result);
      return Response.json({ status: 'ok', ...result, left: left(quota, config) });
    } catch (error) {
      const kind = error instanceof AiError ? error.kind : 'busy';
      console.error(`[trip-ai] failed: ${kind}`);
      return Response.json({
        status: 'unavailable',
        message: 'ผู้ช่วย AI ไม่ว่างตอนนี้ แผนที่จัดไว้แล้วยังใช้ได้ครบ ลองใหม่อีกครั้งในอีกสักครู่',
        left: left(quota, config),
      });
    }
  } catch (error) {
    return errorResponse(error);
  }
}
