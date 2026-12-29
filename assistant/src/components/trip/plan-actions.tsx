'use client';

/** Share / save / print. Saved plans are just links kept in this browser. */

import * as React from 'react';
import Link from 'next/link';
import { Bookmark, Printer, Share2 } from 'lucide-react';
import { sitePath } from '@/lib/site';

const KEY = 'siamatlas:plans';
interface SavedPlan {
  href: string;
  title: string;
}

function isSaved(value: unknown): value is SavedPlan {
  const v = value as SavedPlan | null;
  return typeof v?.href === 'string' && v.href.startsWith('/plan?') && typeof v.title === 'string';
}

function parseSaved(raw: string): SavedPlan[] {
  try {
    const value: unknown = JSON.parse(raw || '[]');
    return Array.isArray(value) ? value.filter(isSaved).slice(0, 10) : [];
  } catch {
    return [];
  }
}

function readRaw(): string {
  try {
    return localStorage.getItem(KEY) ?? '';
  } catch {
    return '';
  }
}

export function PlanActions({ href, title }: { href: string; title: string }) {
  const [note, setNote] = React.useState('');

  async function share(): Promise<void> {
    const url = new URL(sitePath(href), window.location.origin).toString();
    try {
      if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setNote('คัดลอกลิงก์แล้ว วางส่งใน LINE ได้เลย');
    } catch (error) {
      if ((error as Error).name !== 'AbortError') setNote('คัดลอกไม่สำเร็จ คัดลอกจากแถบที่อยู่เว็บแทนได้');
    }
  }

  function save(): void {
    try {
      const plans = [{ href, title }, ...parseSaved(readRaw()).filter((p) => p.href !== href)].slice(0, 10);
      localStorage.setItem(KEY, JSON.stringify(plans));
      setNote('บันทึกในเครื่องนี้แล้ว ดูได้ที่หน้าวางแผนทริป');
    } catch {
      setNote('เบราว์เซอร์นี้ไม่ให้บันทึก ใช้ปุ่มแชร์เก็บลิงก์แทนได้');
    }
  }

  const button =
    'press inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 font-display text-[14px] font-semibold text-fg shadow-[0_3px_0_rgba(80,50,30,0.14)] hover:bg-orange-soft';
  return (
    <div className="flex flex-wrap items-center gap-2 print:hidden">
      <button type="button" onClick={share} className={button}>
        <Share2 className="h-4 w-4" aria-hidden /> แชร์แผน
      </button>
      <button type="button" onClick={save} className={button}>
        <Bookmark className="h-4 w-4" aria-hidden /> บันทึก
      </button>
      <button type="button" onClick={() => window.print()} className={button}>
        <Printer className="h-4 w-4" aria-hidden /> พิมพ์
      </button>
      <span role="status" className="text-[13px] font-medium text-jade">
        {note}
      </span>
    </div>
  );
}

function subscribe(callback: () => void): () => void {
  window.addEventListener('storage', callback);
  return () => window.removeEventListener('storage', callback);
}

export function SavedPlans() {
  const raw = React.useSyncExternalStore(subscribe, readRaw, () => '');
  const plans = React.useMemo(() => parseSaved(raw), [raw]);
  if (plans.length === 0) return null;
  return (
    <section className="mt-10">
      <h2 className="font-display text-[20px] font-bold text-fg">แผนที่บันทึกไว้</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {plans.map((plan) => (
          <li key={plan.href}>
            <Link href={plan.href} className="press block rounded-full bg-white px-4 py-2 text-[14px] text-fg hover:bg-orange-soft">
              {plan.title}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
