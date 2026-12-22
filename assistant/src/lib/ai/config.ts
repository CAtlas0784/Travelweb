/**
 * AI settings, all from environment variables so limits can be changed in
 * Vercel without touching code. With no key the site simply works without AI.
 */

function int(value: string | undefined, fallback: number): number {
  return value && /^\d{1,6}$/.test(value.trim()) ? Number(value) : fallback;
}

export function aiConfig(env: Record<string, string | undefined> = process.env) {
  const apiKey = env.DEEPSEEK_API_KEY?.trim() ?? '';
  return {
    apiKey,
    /** On whenever a key exists, unless AI_ENABLED=false. */
    enabled: apiKey.length > 0 && env.AI_ENABLED?.trim().toLowerCase() !== 'false',
    /** Requests per visitor per day. */
    dailyPerUser: int(env.AI_DAILY_PER_USER, 15),
    /** /plan?demo=<code> raises that browser's limit for the day. */
    demoCode: env.AI_DEMO_CODE?.trim() ?? '',
    demoLimit: int(env.AI_DEMO_LIMIT, 300),
    /** Per network per hour. High, because a classroom shares one address. */
    hourlyPerIp: int(env.AI_HOURLY_PER_IP, 300),
  };
}

export type AiConfig = ReturnType<typeof aiConfig>;
