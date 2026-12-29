import type { Metadata } from 'next';
import { EventsView } from './view';

export const metadata: Metadata = {
  title: 'งานเทศกาลที่กำลังจะมา ทั่วไทย',
  description: 'งานเทศกาล เคานต์ดาวน์ งานดอกไม้ และงานวิ่งที่กำลังจะมา นับถอยหลังวัน พร้อมที่มาของทุกงาน และจัดทริปไปงานได้ทันที',
};

export default async function EventsPage({ searchParams }: { searchParams: Promise<{ month?: string; province?: string; kind?: string }> }) {
  return <EventsView params={await searchParams} />;
}
