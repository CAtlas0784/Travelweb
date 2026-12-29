import type { Metadata } from 'next';
import { MarketsView } from './view';

export const metadata: Metadata = {
  title: 'ถนนคนเดินและตลาดนัดที่เปิดวันนี้ ทั่วไทย',
  description: 'ดูว่าวันนี้มีถนนคนเดิน ตลาดนัด ตลาดน้ำ และไนท์มาร์เก็ตที่ไหนเปิดอยู่บ้าง แยกตามวันและจังหวัด',
};

export default async function MarketsPage({ searchParams }: { searchParams: Promise<{ day?: string; province?: string }> }) {
  return <MarketsView params={await searchParams} />;
}
