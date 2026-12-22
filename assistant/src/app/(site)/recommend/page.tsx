import { ThemeIcon } from '@/components/ui/topic-icon';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Sparkles } from 'lucide-react';
import { PlaceCard } from '@/components/places/place-card';
import { SkyDecor } from '@/components/scenery/scenery';
import { THEMES, recommend } from '@/lib/recommend';
import { getFeaturedPlaces, getProvinceList } from '@/lib/data-sources/store';

export const metadata: Metadata = {
  title: 'ให้เราแนะนำที่เที่ยว',
  description: 'บอกว่าชอบแบบไหน ไปแถวไหน แล้วรับรายการสถานที่จริงที่ตรงใจ พร้อมเหตุผลที่แนะนำ',
};

const REGION_CHIPS = [
  { label: 'ภาคเหนือ', q: 'ภาคเหนือ' },
  { label: 'อีสาน', q: 'อีสาน' },
  { label: 'ภาคกลาง', q: 'ภาคกลาง' },
  { label: 'ภาคตะวันออก', q: 'ภาคตะวันออก' },
  { label: 'ภาคตะวันตก', q: 'ภาคตะวันตก' },
  { label: 'ภาคใต้', q: 'ภาคใต้' },
];

const EXAMPLES = ['ทะเลเงียบ ๆ ภาคใต้', 'น้ำตก เชียงใหม่', 'ไปกับครอบครัว เด็กเล็ก', 'วัดเก่า ประวัติศาสตร์ อยุธยา'];

export default async function RecommendPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = (q ?? '').trim().slice(0, 200);
  const result = query ? recommend(query, 9) : null;
  const picks = !result ? getFeaturedPlaces(6, 1) : [];
  const provinceCount = getProvinceList().length;

  const understoodParts = result
    ? [
        ...result.matchedThemes.map((t) => t.label.split(' ')[0]),
        ...result.matchedProvinces,
        ...result.matchedRegions.map((slug) => REGION_CHIPS.find((r) => r.q.includes(slug))?.label ?? slug),
      ]
    : [];

  return (
    <div className="relative overflow-hidden">
      <SkyDecor className="opacity-80" />
      <div className="relative mx-auto w-full max-w-5xl px-4 py-10 sm:px-8">
        <span className="pill-heading text-[19px]">
          <Sparkles className="mr-1.5 inline h-5 w-5 -translate-y-px" aria-hidden />
          ให้เราแนะนำที่เที่ยว
        </span>

        {/* the "conversation" */}
        <div className="mt-6 max-w-2xl rounded-3xl rounded-tl-md bg-white p-5 shadow-[0_8px_22px_rgba(80,50,30,0.12)]">
          <p className="font-display text-[17px] font-bold text-fg">อยากไปเที่ยวแบบไหน? บอกมาได้เลย</p>
          <p className="mt-1 text-sm text-fg-muted">
            พิมพ์สไตล์ที่ชอบหรือที่ที่อยากไป เช่น ทะเล น้ำตก วัด ตลาด จังหวัด หรือภาค —
            เราจะเลือกสถานที่จริงที่ตรงใจ และบอกเหตุผลให้ทุกที่ (ใช้การจับคู่ความชอบกับข้อมูลจริง
            ไม่ใช่ AI ที่แต่งข้อความเอง)
          </p>
          <form action="/recommend" method="get" className="mt-4" role="search">
            <div className="flex items-center gap-2 rounded-full border-2 border-fg/10 bg-surface-2 p-1.5">
              <label htmlFor="rec-q" className="sr-only">
                บอกสไตล์ที่ชอบหรือที่ที่อยากไป
              </label>
              <input
                id="rec-q"
                name="q"
                defaultValue={query}
                placeholder="เช่น ทะเลเงียบ ๆ ภาคใต้ / น้ำตก เชียงใหม่"
                className="h-11 w-full min-w-0 rounded-full bg-transparent px-4 text-[15px] text-fg placeholder:text-fg-subtle focus:outline-none"
              />
              <button type="submit" className="pill-button press h-11 shrink-0 px-6 text-[15px]">
                แนะนำเลย
              </button>
            </div>
          </form>
        </div>

        {/* quick picks = the user's side of the chat */}
        <div className="mt-5 flex flex-wrap gap-2" aria-label="เลือกสไตล์ที่ชอบ">
          {THEMES.map((t) => (
            <Link
              key={t.id}
              href={`/recommend?q=${encodeURIComponent(t.words[0])}`}
              className="press inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-medium text-fg shadow-[0_3px_0_rgba(80,50,30,0.12)] hover:bg-orange-soft"
            >
              <ThemeIcon id={t.id} /> {t.label}
            </Link>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {REGION_CHIPS.map((r) => (
            <Link
              key={r.q}
              href={`/recommend?q=${encodeURIComponent(r.q)}`}
              className="press rounded-full bg-grass/30 px-4 py-1.5 text-sm font-medium text-fg hover:bg-grass/50"
            >
              {r.label}
            </Link>
          ))}
        </div>

        {result ? (
          <section className="mt-10" aria-live="polite">
            <div className="max-w-2xl rounded-3xl rounded-tr-md bg-pill/15 p-5">
              {result.understood && result.recommendations.length > 0 ? (
                <p className="text-[15px] text-fg">
                  {understoodParts.length > 0 ? (
                    <>
                      เข้าใจว่าคุณสนใจ{' '}
                      <b className="font-display">{understoodParts.join(' · ')}</b> —{' '}
                    </>
                  ) : null}
                  เลือกมาให้ {result.recommendations.length} แห่ง เรียงจากข้อมูลครบและมีรูปจริงก่อน
                </p>
              ) : (
                <p className="text-[15px] text-fg">
                  ยังหาสถานที่ที่ตรงกับ &ldquo;{query}&rdquo; ไม่เจอ ลองบอกเป็นประเภท (เช่น ทะเล น้ำตก วัด)
                  หรือชื่อจังหวัด จากทั้งหมด {provinceCount} จังหวัด หรือกดตัวเลือกด้านบนได้เลย
                </p>
              )}
            </div>
            {result.recommendations.length > 0 && (
              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {result.recommendations.map((r) => (
                  <PlaceCard
                    key={r.place.id}
                    place={r.place}
                    note={r.reasons.slice(0, 3).join(' · ')}
                    provinceName={null}
                  />
                ))}
              </div>
            )}
          </section>
        ) : (
          <section className="mt-10">
            <p className="font-display text-[16px] font-bold text-fg">ลองถามแบบนี้ดู</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {EXAMPLES.map((e) => (
                <Link
                  key={e}
                  href={`/recommend?q=${encodeURIComponent(e)}`}
                  className="press rounded-full border-2 border-white bg-white/70 px-4 py-2 text-sm text-fg hover:bg-white"
                >
                  “{e}”
                </Link>
              ))}
            </div>
            {picks.length > 0 && (
              <>
                <h2 className="mt-10 font-display text-[18px] font-bold text-fg">หรือเริ่มจากที่เราชอบ</h2>
                <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {picks.map((p) => (
                    <PlaceCard key={p.id} place={p} provinceName={null} />
                  ))}
                </div>
              </>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
