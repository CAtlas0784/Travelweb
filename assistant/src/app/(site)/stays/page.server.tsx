import type { Metadata } from 'next';
import { StaysView } from './view';

export const metadata: Metadata = {
  title: 'หาที่พักใกล้ฉัน ทั่วไทย ตามงบ',
  description: 'โรงแรม รีสอร์ท โฮมสเตย์ทั่วไทย กรองตามจังหวัดและงบต่อคืน หรือหาที่พักใกล้ตำแหน่งของคุณ พร้อมเบอร์โทร',
};

export default async function StaysPage({ searchParams }: { searchParams: Promise<{ province?: string; max?: string; page?: string }> }) {
  return <StaysView params={await searchParams} />;
}
