import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ExternalLink, Globe, MapPin, Navigation, Phone, ShieldCheck } from 'lucide-react';
import { getNearbyPlaces, getPlaceBySlug } from '@/lib/data-sources/store';
import { Card, Badge, Separator } from '@/components/ui/primitives';
import { PlaceCard } from '@/components/places/place-card';
import { PlaceMapView } from '@/components/places/place-map-view';
import { Markdown } from '@/components/content/markdown';
import { thumb } from '@/lib/images';
import { entryFeeText } from '@/lib/trip/fees';
import { getStaysNear } from '@/lib/data-sources/stays-store';
import { StayRow } from '@/components/stays/stay-card';
import { formatDate } from '@/lib/utils';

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
  const { slug } = await params;
  const detail = getPlaceBySlug(slug);
  if (!detail) notFound();

  const { province, region, categories, source, related } = detail;
  const description = detail.descriptionTh ?? detail.descriptionEn ?? '';
  const nearby = getNearbyPlaces(detail, 6);
  const stays =
    detail.latitude !== null && detail.longitude !== null
      ? getStaysNear({ lat: detail.latitude, lng: detail.longitude, radiusKm: 20, limit: 4 })
      : [];
  const hasCoords = detail.latitude !== null && detail.longitude !== null;

  return (
    <article>
      {/* ---------- Map band: the place seen from above ---------- */}
      <nav
        className="mx-auto flex w-full max-w-6xl items-center gap-1.5 px-4 pt-6 text-sm text-fg-muted sm:px-6"
        aria-label="Breadcrumb"
      >
        <Link href="/explore" className="hover:text-accent">Explore</Link>
        {province && (
          <>
            <span>/</span>
            <Link href={`/provinces/${province.slug}`} className="hover:text-accent">
              {province.nameTh}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-fg">{detail.nameTh}</span>
      </nav>

      <div className="mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6">
        <div className="map-plate chart-frame relative h-[340px] overflow-hidden rounded-lg sm:h-[400px]">
          {hasCoords ? (
            <PlaceMapView
              lat={detail.latitude as number}
              lng={detail.longitude as number}
              nameTh={detail.nameTh}
              nearby={nearby.map((n) => ({
                slug: n.slug,
                nameTh: n.nameTh,
                latitude: n.latitude,
                longitude: n.longitude,
                distanceKm: n.distanceKm,
              }))}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-fg-subtle">
              <Navigation className="h-7 w-7 opacity-50" aria-hidden />
              <p className="text-sm">แหล่งข้อมูลไม่ได้ระบุพิกัดของสถานที่นี้ — จึงไม่วางแผนที่เดา ๆ</p>
            </div>
          )}

          {/* identity panel docked on the chart */}
          <div className="absolute bottom-4 left-4 right-4 rounded-lg border border-border-strong bg-surface/95 p-4 backdrop-none sm:right-auto sm:max-w-[520px]">
            <h1 className="font-display text-[26px] font-bold leading-tight text-fg sm:text-[30px]">
              {detail.nameTh}
            </h1>
            {detail.nameEn && <p className="mt-0.5 text-[15px] text-fg-muted">{detail.nameEn}</p>}
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              {categories.map((category) => (
                <Badge key={category.slug} variant={category.parentSlug === null ? 'accent' : 'default'}>
                  {category.nameTh}
                </Badge>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ---------- quick facts row ---------- */}
      <div className="mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-fg-muted">
          {region && (
            <Link href={`/explore?region=${region.slug}`} className="flex items-center gap-1.5 hover:text-accent">
              <MapPin className="h-4 w-4" /> {region.nameTh}
            </Link>
          )}
          {detail.websiteUrl && (
            <a
              href={detail.websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-accent hover:underline"
            >
              <Globe className="h-4 w-4" /> เว็บไซต์ <ExternalLink className="h-3 w-3" />
            </a>
          )}
          {detail.phone && (
            <span className="flex items-center gap-1.5">
              <Phone className="h-4 w-4" /> {detail.phone}
            </span>
          )}
          {hasCoords && (
            <span className="font-mono text-[12.5px] text-fg-subtle">
              {detail.latitude!.toFixed(5)}, {detail.longitude!.toFixed(5)}
            </span>
          )}
        </div>
      </div>

      {/* ---------- photo gallery (real, freely-licensed photos with credit) ---------- */}
      {detail.images.length > 0 && (
        <section className="mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6" aria-label="รูปสถานที่">
          {/* One equal-width column per photo (max 3) so a row never leaves a gap. */}
          <div
            className={
              detail.images.length === 1
                ? 'mx-auto grid max-w-2xl gap-4'
                : detail.images.length === 2
                  ? 'grid gap-4 sm:grid-cols-2'
                  : 'grid gap-4 sm:grid-cols-3'
            }
          >
            {detail.images.slice(0, 3).map((image, i) => (
              <figure
                key={image.url}
                className="polaroid pb-3"
                style={{ transform: `rotate(${[-1.2, 1.4, -0.8][i] ?? 0}deg)` }}
              >
                <img
                  src={thumb(image.url, detail.images.length === 1 ? 960 : 500)}
                  alt={image.alt ?? detail.nameTh}
                  loading={i === 0 ? 'eager' : 'lazy'}
                  className="aspect-[4/3] w-full rounded-[3px] object-cover"
                />
                {image.credit && (
                  <figcaption className="mt-2 px-1 text-[11px] leading-snug text-fg-subtle">
                    ภาพ: {image.credit}
                  </figcaption>
                )}
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* ---------- content ---------- */}
      <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-6">
            <h2 className="font-display text-[18px] font-semibold text-fg">เกี่ยวกับสถานที่นี้</h2>
            {description ? (
              <div className="message-content mt-3 text-fg-muted">
                <Markdown content={description} />
              </div>
            ) : (
              <p className="mt-3 text-sm text-fg-muted">
                ยังไม่มีคำอธิบายจากแหล่งข้อมูล — จะแสดงเมื่อแหล่งข้อมูลระบุ ระหว่างนี้เว็บไม่เดาเนื้อหาแทน
              </p>
            )}
          </Card>

          {detail.wikipedia && (
            <Card className="p-6">
              <h2 className="font-display text-[18px] font-semibold text-fg">เรื่องราวของสถานที่นี้</h2>
              <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-fg-muted">
                {detail.wikipedia.extract}
              </p>
              <p className="mt-3 text-xs text-fg-subtle">
                สรุปจาก{' '}
                <a
                  href={detail.wikipedia.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent underline underline-offset-2"
                >
                  Wikipedia ({detail.wikipedia.lang}): {detail.wikipedia.title}
                </a>{' '}
                · CC BY-SA
              </p>
            </Card>
          )}

          <Card className="p-6">
            <h2 className="font-display text-[18px] font-semibold text-fg">ข้อมูลใช้งานจริง</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex gap-3">
                <dt className="w-32 shrink-0 text-fg-subtle">ที่อยู่</dt>
                <dd className="text-fg-muted">
                  {detail.addressTh ??
                    [detail.districtNameTh, province?.nameTh].filter(Boolean).join(' · ') ??
                    'ไม่ระบุ'}
                </dd>
              </div>
              <div className="flex gap-3">
                <dt className="w-32 shrink-0 text-fg-subtle">เวลาเปิด</dt>
                <dd className="text-fg-muted">{detail.openingHoursRaw ?? 'ไม่ระบุ — ตรวจสอบกับสถานที่'}</dd>
              </div>
              <div className="flex gap-3">
                <dt className="w-32 shrink-0 text-fg-subtle">ค่าเข้า</dt>
                <dd className="text-fg-muted">{entryFeeText(detail.admissionRaw) ?? 'ไม่ระบุ — ตรวจสอบกับสถานที่'}</dd>
              </div>
              <div className="flex gap-3">
                <dt className="w-32 shrink-0 text-fg-subtle">พิกัด</dt>
                <dd className="text-fg-muted">
                  {hasCoords
                    ? `${detail.latitude!.toFixed(5)}, ${detail.longitude!.toFixed(5)} — ดูบนแผนที่ด้านบน`
                    : 'แหล่งข้อมูลไม่มีพิกัด'}
                </dd>
              </div>
            </dl>
          </Card>
        </div>

        <aside className="space-y-6">
          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-display text-[16px] font-semibold text-fg">
              <ShieldCheck className="h-4 w-4 text-success" /> แหล่งที่มาของข้อมูล
            </h2>
            {source ? (
              <div className="mt-3 text-sm text-fg-muted">
                <p>{source.attribution}</p>
                <p className="mt-1.5 text-xs text-fg-subtle">
                  สิทธิ์ใช้งาน: {source.license}
                  {detail.lastUpdated ? ` · บันทึกต้นทางอัปเดต ${formatDate(detail.lastUpdated)}` : ''}
                  {' · '}snapshot: {detail.dataStatus === 'official' ? 'ข้อมูลเปิดทางการ' : detail.dataStatus}
                </p>
                {source.datasetUrl && (
                  <a
                    href={source.datasetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1 text-xs text-accent hover:underline"
                  >
                    ชุดข้อมูลต้นทาง <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            ) : (
              <p className="mt-3 text-sm text-fg-muted">
                ไม่พบข้อมูลแหล่งที่มาของรายการนี้ — โปรดถือว่าเนื้อหายังไม่ตรวจสอบ
              </p>
            )}
          </Card>

          {nearby.length > 0 && (
            <Card className="p-5">
              <h2 className="flex items-center gap-2 font-display text-[16px] font-semibold text-fg">
                <Navigation className="h-4 w-4 text-sky" /> แหล่งท่องเที่ยวใกล้เคียง
              </h2>
              <p className="mt-1.5 text-xs text-fg-subtle">
                ระยะทางเส้นตรงโดยประมาณ คำนวณจากพิกัดจริงของแต่ละรายการ
              </p>
              <ul className="mt-3 space-y-0">
                {nearby.map((n) => (
                  <li key={n.id} className="flex items-baseline gap-3 border-b border-border/60 py-2.5 text-sm last:border-b-0">
                    <Link href={`/places/${n.slug}`} className="min-w-0 flex-1 truncate text-fg hover:text-accent">
                      {n.nameTh}
                    </Link>
                    <span className="dots-leader hidden w-6 flex-1 sm:block" />
                    <span className="font-mono text-[12px] font-bold tabular-nums text-sky">
                      {n.distanceKm.toLocaleString('th-TH')} กม.
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {stays.length > 0 && (
            <Card className="p-5">
              <h2 className="font-display text-[16px] font-semibold text-fg">ที่พักใกล้ที่นี่</h2>
              <p className="mt-1.5 text-xs text-fg-subtle">ช่วงราคาอ้างอิงจาก ททท. ไม่ใช่ราคาจองวันนี้</p>
              <ul className="mt-2 divide-y divide-border">
                {stays.map((stay) => (
                  <StayRow key={stay.id} stay={stay} />
                ))}
              </ul>
            </Card>
          )}

          {related.length > 0 && (
            <>
              <Separator />
              <section>
                <h2 className="font-display text-[16px] font-semibold text-fg">สถานที่เกี่ยวข้อง</h2>
                <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                  {related.slice(0, 4).map((relatedPlace) => (
                    <PlaceCard
                      key={relatedPlace.id}
                      place={relatedPlace}
                      provinceName={province?.nameTh ?? null}
                    />
                  ))}
                </div>
              </section>
            </>
          )}
        </aside>
      </div>
    </article>
  );
}
