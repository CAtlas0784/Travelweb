/**
 * Minimal DeepSeek chat client (server only). Thinking is switched off: it is on
 * by default and its hidden tokens are billed as output, the expensive kind.
 * Prices: https://api-docs.deepseek.com/quick_start/pricing (read 2026-12-23).
 */

export const AI_MODEL = 'deepseek-flash';
/** AI_BASE_URL exists for tests against a local stand-in server. */
const endpoint = () => `${process.env.AI_BASE_URL ?? 'https://api.deepseek.com'}/chat/completions`;
const TIMEOUT_MS = 25_000;

export interface AiUsage {
  cachedInput: number;
  freshInput: number;
  output: number;
}

export type AiFailure = 'auth' | 'balance' | 'busy' | 'timeout' | 'bad_reply';

export class AiError extends Error {
  constructor(readonly kind: AiFailure) {
    super(`ai:${kind}`);
    this.name = 'AiError';
  }
}

/** USD for one call. Peak (double price): Mon–Fri 01–04 and 06–10 UTC. */
export function costUsd(usage: AiUsage, at: Date = new Date()): number {
  const hour = at.getUTCHours();
  const weekday = at.getUTCDay() >= 1 && at.getUTCDay() <= 5;
  const peak = weekday && ((hour >= 1 && hour < 4) || (hour >= 6 && hour < 10));
  const base = (usage.cachedInput * 0.003 + usage.freshInput * 0.15 + usage.output * 0.6) / 1_000_000;
  return peak ? base * 2 : base;
}

interface ChatReply {
  choices?: Array<{ message?: { content?: string | null }; finish_reason?: string }>;
  usage?: { prompt_tokens?: number; completion_tokens?: number; prompt_cache_hit_tokens?: number };
}

export async function askForJson(options: {
  apiKey: string;
  system: string;
  user: string;
  maxTokens: number;
  fetchImpl?: typeof fetch;
}): Promise<{ json: unknown; usage: AiUsage }> {
  const { apiKey, system, user, maxTokens, fetchImpl = fetch } = options;
  let response: Response;
  try {
    response = await fetchImpl(endpoint(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: AI_MODEL,
        thinking: { type: 'disabled' },
        response_format: { type: 'json_object' },
        max_tokens: maxTokens,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new AiError('timeout');
  }
  if (response.status === 401) throw new AiError('auth');
  if (response.status === 402) throw new AiError('balance');
  if (!response.ok) throw new AiError('busy');

  const reply = (await response.json().catch(() => null)) as ChatReply | null;
  const cached = reply?.usage?.prompt_cache_hit_tokens ?? 0;
  const usage: AiUsage = {
    cachedInput: cached,
    freshInput: Math.max(0, (reply?.usage?.prompt_tokens ?? 0) - cached),
    output: reply?.usage?.completion_tokens ?? 0,
  };
  try {
    return { json: JSON.parse(reply?.choices?.[0]?.message?.content?.trim() ?? ''), usage };
  } catch {
    throw new AiError('bad_reply');
  }
}
