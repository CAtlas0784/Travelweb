'use client';

/**
 * "ปรับแผนด้วย AI": quick wishes or one short sentence → a rearranged plan. Not
 * an open chat. Hidden when the server has no key, so the page never shows a
 * button that cannot work. The last answer is kept in sessionStorage, keyed by
 * the plan's URL, because applying it navigates to a new URL.
 */

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles } from 'lucide-react';

const WISHES = ['ขอเดินทางน้อยลง', 'เน้นที่เข้าฟรี', 'เหมาะกับเด็กและผู้ใหญ่สูงอายุ', 'เน้นธรรมชาติและถ่ายรูปสวย'];
const MAX = 200;
const storeKey = (href: string) => `siamatlas:ai:${href}`;

interface Reply {
  status: 'ok' | 'off_topic' | 'too_long' | 'quota' | 'unavailable';
  message?: string;
  href?: string;
  summary?: string;
  why?: Record<string, string>;
  left?: number;
}

function readAnswer(href: string): string {
  try {
    return sessionStorage.getItem(storeKey(href)) ?? '';
  } catch {
    return '';
  }
}

const noSubscribe = () => () => {};

async function sendDemoCode(): Promise<boolean> {
  const code = new URLSearchParams(window.location.search).get('demo');
  if (!code) return false;
  const response = await fetch('/api/trip-ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ demo: code }),
  }).catch(() => null);
  return response?.ok === true && (await response.json()).status === 'demo';
}

/** On the empty /plan page: confirms that ?demo=<code> raised the limit. */
export function DemoUnlock() {
  const [unlocked, setUnlocked] = React.useState(false);
  React.useEffect(() => {
    let cancelled = false;
    void sendDemoCode().then((ok) => {
      if (ok && !cancelled) setUnlocked(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  if (!unlocked) return null;
  return (
    <p role="status" className="mb-4 rounded-2xl bg-jade-soft px-4 py-3 text-[14px] font-medium text-jade">
      เปิดโหมดนำเสนอแล้ว เครื่องนี้ใช้ผู้ช่วย AI ได้มากขึ้นวันนี้
    </p>
  );
}

export function AiHelper({ href, placeNames }: { href: string; placeNames: Record<string, string> }) {
  const router = useRouter();
  const [state, setState] = React.useState<{ enabled: boolean; left: number } | null>(null);
  const [note, setNote] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState('');
  const [navigating, startNavigation] = React.useTransition();
  const saved = React.useSyncExternalStore(noSubscribe, () => readAnswer(href), () => '');
  const answer = React.useMemo(() => {
    try {
      return saved ? (JSON.parse(saved) as { summary: string; why: Record<string, string> }) : null;
    } catch {
      return null;
    }
  }, [saved]);

  React.useEffect(() => {
    let cancelled = false;
    async function check(): Promise<void> {
      await sendDemoCode();
      const response = await fetch('/api/trip-ai').catch(() => null);
      if (!cancelled && response?.ok) setState(await response.json());
    }
    void check();
    return () => {
      cancelled = true;
    };
  }, []);

  async function ask(text: string): Promise<void> {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch('/api/trip-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: href.split('?')[1], note: text }),
      });
      if (!response.ok) throw new Error(String(response.status));
      const reply = (await response.json()) as Reply;
      if (typeof reply.left === 'number') setState((s) => (s ? { ...s, left: reply.left as number } : s));
      if (reply.status === 'ok' && reply.href) {
        try {
          sessionStorage.setItem(storeKey(reply.href), JSON.stringify({ summary: reply.summary ?? '', why: reply.why ?? {} }));
        } catch {
          // Private mode: the plan still applies, only the explanation is lost.
        }
        setNote('');
        if (reply.href === href) setMessage(reply.summary || 'แผนนี้ลงตัวอยู่แล้ว');
        else startNavigation(() => router.push(reply.href as string, { scroll: false }));
      } else {
        setMessage(reply.message ?? 'ลองใหม่อีกครั้ง');
      }
    } catch {
      setMessage('ติดต่อผู้ช่วยไม่ได้ แผนด้านล่างยังใช้ได้ตามปกติ');
    } finally {
      setBusy(false);
    }
  }

  if (!state?.enabled && !answer) return null;
  const working = busy || navigating;
  const reasons = Object.entries(answer?.why ?? {}).filter(([slug]) => placeNames[slug]);

  return (
    <section className="rounded-3xl bg-white p-5 shadow-[0_8px_22px_rgba(80,50,30,0.12)] print:hidden" aria-label="ปรับแผนด้วย AI">
      <h2 className="flex items-center gap-2 font-display text-[18px] font-bold text-fg">
        <Sparkles className="h-5 w-5 text-orange" aria-hidden /> ปรับแผนด้วย AI
      </h2>
      {answer?.summary && <p className="mt-2 rounded-2xl bg-orange-soft px-4 py-3 text-[15px] leading-relaxed text-fg">{answer.summary}</p>}
      {reasons.length > 0 && (
        <details className="mt-2">
          <summary className="cursor-pointer text-[13.5px] font-medium text-accent">ทำไมเลือกที่เหล่านี้</summary>
          <ul className="mt-2 space-y-1 text-[14px] text-fg-muted">
            {reasons.map(([slug, text]) => (
              <li key={slug}>
                <b className="font-medium text-fg">{placeNames[slug]}</b> {text}
              </li>
            ))}
          </ul>
        </details>
      )}
      {state?.enabled && (
        <>
          <div className="mt-3 flex flex-wrap gap-2">
            {WISHES.map((wish) => (
              <button
                key={wish}
                type="button"
                disabled={working || state.left === 0}
                onClick={() => ask(wish)}
                className="press rounded-full border border-border bg-surface-2 px-3.5 py-1.5 text-[13.5px] text-fg hover:bg-orange-soft disabled:opacity-50"
              >
                {wish}
              </button>
            ))}
          </div>
          <form
            method="post" // sent by script; "get" would look like a page change to NavProgress
            className="mt-3 flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (note.trim()) void ask(note);
            }}
          >
            <label htmlFor="ai-note" className="sr-only">
              บอกสิ่งที่อยากปรับในแผน
            </label>
            <input
              id="ai-note"
              value={note}
              maxLength={MAX}
              onChange={(event) => setNote(event.target.value)}
              placeholder="หรือบอกเอง เช่น วันแรกถึงบ่าย ขอแค่ที่เดียว"
              className="h-11 min-w-0 flex-1 rounded-full border border-border bg-surface-2 px-4 text-[15px] text-fg placeholder:text-fg-subtle"
            />
            <button
              type="submit"
              disabled={working || state.left === 0 || !note.trim()}
              className="pill-button press h-11 shrink-0 px-5 text-[15px] disabled:opacity-50"
            >
              ปรับแผน
            </button>
          </form>
          <p role="status" className="mt-2 min-h-5 text-[13px] text-fg-muted">
            {working
              ? 'กำลังจัดแผนใหม่ ใช้เวลาไม่กี่วินาที…'
              : message || `วันนี้ปรับได้อีก ${state.left} ครั้ง · AI เลือกจากสถานที่จริงในเว็บเท่านั้น ส่วนงบระบบคิดให้`}
          </p>
        </>
      )}
    </section>
  );
}
