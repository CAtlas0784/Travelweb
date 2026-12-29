import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPlaceBySlug } from '@/lib/data-sources/store';
import { placePage } from './data';
import { PlaceView } from './view';

interface PlacePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PlacePageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const detail = getPlaceBySlug(slug);
    if (!detail) return { title: 'Place not found' };
    const title = detail.nameEn ?? detail.nameTh;
    const description =
      (detail.descriptionEn ?? detail.descriptionTh ?? '').slice(0, 155) || undefined;
    return {
      title,
      description,
      alternates: { canonical: `/places/${slug}` },
    };
  } catch {
    return { title: 'Place' };
  }
}

export default async function PlacePage({ params }: PlacePageProps) {
  const page = placePage((await params).slug);
  if (!page) notFound();
  return <PlaceView {...page} />;
}
