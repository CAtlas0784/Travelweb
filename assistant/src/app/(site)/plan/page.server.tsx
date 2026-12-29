import type { Metadata } from 'next';
import { PlanView, planMetadata, planTitle, tripFrom } from './view';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const trip = tripFrom(await searchParams);
  if (!trip) return planMetadata;
  const title = planTitle(trip);
  // Shared plans are personal: good previews in chat apps, kept out of search.
  return {
    title,
    description: `แผนเที่ยวรายวันสำหรับ ${trip.people} คน พร้อมที่พักและงบรวม`,
    robots: { index: false },
    openGraph: { title, description: 'เปิดดูแผนรายวัน แผนที่ และงบรวมบน SiamAtlas' },
  };
}

export default async function PlanPage({ searchParams }: { searchParams: SearchParams }) {
  return <PlanView params={await searchParams} />;
}
