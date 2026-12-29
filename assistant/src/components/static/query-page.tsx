'use client';

/**
 * GitHub Pages build only: a page whose content depends on the URL query. The
 * server build renders it on request; here the same view renders in the
 * browser, once the data files it needs have arrived.
 */

import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import { PageLoading } from '@/components/motion/page-loading';

export type Query = Record<string, string | string[] | undefined>;

interface QueryPageProps {
  children: (query: Query) => React.ReactNode;
  /** Data the view reads when there is a query. */
  load?: () => Promise<unknown>;
  /** The view without a query, already rendered at build time. */
  initial?: React.ReactNode;
}

function toQuery(search: URLSearchParams): Query {
  const query: Query = {};
  for (const key of new Set(search.keys())) {
    const all = search.getAll(key);
    query[key] = all.length > 1 ? all : all[0];
  }
  return query;
}

/** Keeps the first value of a repeated key. */
export function firstValues(query: Query): Record<string, string | undefined> {
  return Object.fromEntries(Object.entries(query).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]));
}

function Inner({ children, load, initial }: QueryPageProps) {
  const search = useSearchParams();
  const [state, setState] = React.useState<'loading' | 'ready' | 'failed'>(load ? 'loading' : 'ready');

  // Starts on arrival, so the data is usually there before the first search.
  React.useEffect(() => {
    if (state !== 'loading' || !load) return;
    let cancelled = false;
    load().then(
      () => !cancelled && setState('ready'),
      () => !cancelled && setState('failed'),
    );
    return () => {
      cancelled = true;
    };
  }, [state, load]);

  if (search.size === 0) return initial ?? children({});
  if (state === 'ready') return children(toQuery(search));
  if (state === 'loading') return <PageLoading />;
  return (
    <div className="mx-auto w-full max-w-xl px-4 py-20 text-center" role="alert">
      <p className="font-display text-[18px] font-bold text-fg">โหลดข้อมูลไม่สำเร็จ</p>
      <p className="mt-1 text-[15px] text-fg-muted">เช็กอินเทอร์เน็ตแล้วลองอีกครั้ง</p>
      <button type="button" onClick={() => setState('loading')} className="pill-button press mt-5 px-6 py-2.5 text-[15px]">
        ลองใหม่
      </button>
    </div>
  );
}

export function QueryPage(props: QueryPageProps) {
  return (
    <React.Suspense fallback={<PageLoading />}>
      <Inner {...props} />
    </React.Suspense>
  );
}
