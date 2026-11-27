'use client';

/**
 * Global error boundary: logs server-side via console and offers recovery.
 * Never shows stack traces to users.
 */

import * as React from 'react';
import Link from 'next/link';
import { TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/primitives';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error('[app] render error', error);
  }, [error]);

  return (
    <main className="flex flex-1 items-center justify-center px-6 py-24">
      <Card className="chart-frame max-w-md p-10 text-center">
        <TriangleAlert className="mx-auto h-10 w-10 text-danger" aria-hidden />
        <h1 className="font-display mt-5 text-2xl font-semibold text-fg">มีบางอย่างผิดพลาด</h1>
        <p className="mt-3 text-sm leading-relaxed text-fg-muted">
          หน้านี้แสดงผลไม่สำเร็จ ระบบได้บันทึกข้อผิดพลาดไว้แล้ว ลองโหลดใหม่อีกครั้ง
        </p>
        <div className="mt-7 flex justify-center gap-3">
          <Button onClick={reset}>ลองอีกครั้ง</Button>
          <Button variant="outline" asChild>
            <Link href="/">หน้าแรก</Link>
          </Button>
        </div>
      </Card>
    </main>
  );
}
