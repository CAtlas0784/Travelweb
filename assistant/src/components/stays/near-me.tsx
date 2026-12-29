'use client';

import * as React from 'react';
import { LocateFixed } from 'lucide-react';
import { StayCard } from './stay-card';
import type { StayRecord } from '@/lib/data-sources/types';
import { STATIC_SITE } from '@/lib/site';

type State =
  | { status: 'idle' | 'locating' }
  | { status: 'error'; message: string }
  | ({ status: 'done' } & Found);

interface Found {
  radiusKm: number;
  stays: Array<StayRecord & { distanceKm: number }>;
}

/** Null when the position is outside Thailand. */
async function findStays(query: { lat: number; lng: number; maxPrice?: number }): Promise<Found | null> {
  if (STATIC_SITE) {
    // Same limits as /api/stays/near; here the position never leaves the device.
    if (query.lat < 5 || query.lat > 21 || query.lng < 97 || query.lng > 106) return null;
    const [{ loadStays }, { getStaysAround }] = await Promise.all([
      import('@/lib/browser-data'),
      import('@/lib/data-sources/stays-store'),
    ]);
    await loadStays();
    return getStaysAround(query);
  }
  const response = await fetch('/api/stays/near', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(query),
  });
  if (response.status === 400) return null;
  if (!response.ok) throw new Error(String(response.status));
  return (await response.json()) as Found;
}

/** Asks for the location only when the button is pressed. */
export function NearMe({ maxPrice }: { maxPrice?: number }) {
  const [state, setState] = React.useState<State>({ status: 'idle' });

  function locate(): void {
    if (!('geolocation' in navigator)) {
      setState({ status: 'error', message: 'เบราว์เซอร์นี้หาตำแหน่งไม่ได้ เลือกจังหวัดด้านล่างแทนได้เลย' });
      return;
    }
    setState({ status: 'locating' });
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          // Two decimals ≈ 1 km: enough to search, not enough to pinpoint a home.
          const found = await findStays({
            lat: Math.round(coords.latitude * 100) / 100,
            lng: Math.round(coords.longitude * 100) / 100,
            maxPrice,
          });
          if (!found) {
            setState({ status: 'error', message: 'ตำแหน่งของคุณอยู่นอกประเทศไทย เลือกจังหวัดที่จะไปด้านล่างแทนได้เลย' });
            return;
          }
          setState({ status: 'done', ...found });
        } catch {
          setState({ status: 'error', message: 'ค้นหาไม่สำเร็จ ลองกดอีกครั้ง' });
        }
      },
      (error) =>
        setState({
          status: 'error',
          message:
            error.code === error.PERMISSION_DENIED
              ? 'ไม่ได้รับอนุญาตให้ใช้ตำแหน่ง เลือกจังหวัดด้านล่างแทนได้เลย'
              : 'หาตำแหน่งไม่สำเร็จ ลองใหม่ หรือเลือกจังหวัดด้านล่าง',
        }),
      { timeout: 10_000, maximumAge: 300_000 },
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={locate}
        disabled={state.status === 'locating'}
        className="pill-button press px-6 py-3 text-[16px] disabled:opacity-60"
      >
        <LocateFixed className="h-5 w-5" aria-hidden />
        {state.status === 'locating' ? 'กำลังหาตำแหน่ง…' : 'หาที่พักใกล้ฉัน'}
      </button>
      <p className="mt-2 text-[12.5px] text-fg-muted">ใช้ตำแหน่งโดยประมาณครั้งนี้ครั้งเดียว ไม่บันทึกไว้</p>
      <div aria-live="polite">
        {state.status === 'error' && <p className="mt-3 text-[14px] text-danger">{state.message}</p>}
        {state.status === 'done' && (
          <section className="mt-6">
            <h2 className="font-display text-[20px] font-bold text-fg">
              {state.stays.length > 0
                ? `ใกล้คุณ ${state.stays.length} แห่ง ในระยะ ${state.radiusKm} กม.`
                : `ไม่พบที่พักในระยะ ${state.radiusKm} กม.`}
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {state.stays.map((stay) => (
                <StayCard key={stay.id} stay={stay} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
