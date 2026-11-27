import Link from 'next/link';
import { Compass } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/primitives';

export default function NotFound() {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-24">
      <Card className="chart-frame max-w-md p-10 text-center">
        <Compass className="mx-auto h-10 w-10 text-accent" aria-hidden />
        <h1 className="font-display mt-5 text-2xl font-semibold text-fg">ไม่พบหน้านี้บนแผนที่</h1>
        <p className="mt-3 text-sm leading-relaxed text-fg-muted">
          หน้านี้หรือสถานที่นี้ไม่มีอยู่ — อาจถูกเปลี่ยนชื่อ จัดเก็บ หรือลบออกจากการตรวจทานแล้ว
          รายการที่ยังอยู่ทั้งหมดอยู่ในหน้าสำรวจ
        </p>
        <div className="mt-7 flex justify-center gap-3">
          <Button asChild>
            <Link href="/explore">ไปหน้าสำรวจ</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/">หน้าแรก</Link>
          </Button>
        </div>
      </Card>
    </main>
  );
}
