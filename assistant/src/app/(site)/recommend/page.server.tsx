import type { Metadata } from 'next';
import { RecommendView } from './view';

export const metadata: Metadata = {
  title: 'ให้เราแนะนำที่เที่ยว',
  description: 'บอกว่าชอบแบบไหน ไปแถวไหน แล้วรับรายการสถานที่จริงที่ตรงใจ พร้อมเหตุผลที่แนะนำ',
};

export default async function RecommendPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  return <RecommendView params={await searchParams} />;
}
