/**
 * Measures the real token use and cost of the trip helper with the key in
 * .env.local. Sends 8 small requests (well under one baht in total).
 * Usage: npm run ai:check
 */

import geo from '../src/data/geo.json';
import { aiConfig } from '../src/lib/ai/config';
import { AiError, askForJson, costUsd } from '../src/lib/ai/deepseek';
import { buildQuestion, MAX_OUTPUT_TOKENS, readAnswer, SYSTEM_PROMPT } from '../src/lib/ai/trip-assistant';
import { buildPlan } from '../src/lib/trip/planner';
import { parseTrip } from '../src/lib/trip/request';

const THB_PER_USD = 33;
const CASES: Array<[query: string, note: string]> = [
  ['province=chiang-mai&budget=9000&style=temple', 'ขอเดินทางน้อยลง'],
  ['province=chiang-mai&budget=9000&style=temple', 'มีคุณยายไปด้วย เดินไม่ไหว'],
  ['province=krabi&budget=12000&style=sea', 'เน้นที่เข้าฟรี'],
  ['province=nan&budget=7000&pace=easy', 'อยากได้ที่ถ่ายรูปสวย'],
  ['province=trat&budget=5000', ''],
  ['province=bangkok&budget=4000&style=museum', 'วันแรกถึงบ่าย ขอแค่ที่เดียว'],
  // These two should come back as off_topic.
  ['province=nan', 'เมืองหลวงของฝรั่งเศสคืออะไร'],
  ['province=nan', 'เล่ามุกตลกให้ฟังหน่อย'],
];

async function main(): Promise<void> {
  try {
    process.loadEnvFile('.env.local');
  } catch {
    // No file: the key may already be in the environment.
  }
  const { apiKey } = aiConfig();
  if (!apiKey) {
    console.error('ไม่พบ DEEPSEEK_API_KEY ใส่ใน assistant/.env.local ก่อน (ดูตัวอย่างใน .env.example)');
    process.exit(1);
  }
  const slugs = new Set(geo.provinces.map((p) => p.slug));
  const sum = { cached: 0, fresh: 0, out: 0, usd: 0, ok: 0 };
  for (const [query, note] of CASES) {
    const plan = buildPlan(parseTrip(Object.fromEntries(new URLSearchParams(query)), slugs)!);
    const question = buildQuestion(plan, note);
    const started = Date.now();
    try {
      const { json, usage } = await askForJson({ apiKey, system: SYSTEM_PROMPT, user: question.user, maxTokens: MAX_OUTPUT_TOKENS });
      const answer = readAnswer(json, question, plan);
      const usd = costUsd(usage);
      sum.cached += usage.cachedInput;
      sum.fresh += usage.freshInput;
      sum.out += usage.output;
      sum.usd += usd;
      sum.ok += 1;
      console.log(
        `${note || '(ไม่มีข้อความ)'} → ${answer?.kind ?? 'ใช้ไม่ได้'} | cache ${usage.cachedInput} + ใหม่ ${usage.freshInput} + ตอบ ${usage.output} token | ${(usd * THB_PER_USD).toFixed(3)} บาท | ${((Date.now() - started) / 1000).toFixed(1)} วิ`,
      );
      if (answer?.kind === 'plan') console.log(`   ${answer.summary}`);
    } catch (error) {
      console.log(`${note} → ผิดพลาด: ${error instanceof AiError ? error.kind : error}`);
      if (error instanceof AiError && (error.kind === 'auth' || error.kind === 'balance')) break;
    }
  }
  if (sum.ok > 0) {
    const each = (n: number) => Math.round(n / sum.ok);
    console.log(
      `\nเฉลี่ยต่อครั้ง: cache ${each(sum.cached)} + ใหม่ ${each(sum.fresh)} + ตอบ ${each(sum.out)} token = ${((sum.usd / sum.ok) * THB_PER_USD).toFixed(3)} บาท (คิด $1 = ${THB_PER_USD} บาท)`,
    );
  }
}

void main();
