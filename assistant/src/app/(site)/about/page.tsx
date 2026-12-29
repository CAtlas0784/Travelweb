import type { Metadata } from 'next';
import Link from 'next/link';
import { getSnapshotMeta, getAllSources } from '@/lib/data-sources/store';
import { Card, Badge, Separator } from '@/components/ui/primitives';
import { STATIC_SITE } from '@/lib/site';

export const metadata: Metadata = {
  title: 'เกี่ยวกับเว็บและแหล่งข้อมูล',
  description:
    'SiamAtlas ทำงานอย่างไร ข้อมูลมาจากไหน สิทธิ์การใช้งาน และข้อจำกัดที่ควรรู้',
};

export default async function AboutPage() {
  let meta: ReturnType<typeof getSnapshotMeta> | null = null;
  let error: string | null = null;
  try {
    meta = getSnapshotMeta();
  } catch (e) {
    error = e instanceof Error ? e.message : 'Snapshot unavailable.';
  }
  const sources = getAllSources();

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-[32px] font-bold leading-[1.5] text-fg">เกี่ยวกับ SiamAtlas</h1>
      <p className="mt-3 text-base leading-relaxed text-fg-muted">
        เว็บวางแผนเที่ยวไทยที่ให้ทริปสำเร็จรูปแทนรายการผลค้นหา บอกจังหวัด วัน และงบ
        แล้วได้แผนรายวัน ที่พัก งานที่ตรงวัน และงบรวมในหน้าเดียว จากข้อมูลเปิดที่ตามกลับไปดูต้นทางได้
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <h2 className="font-display font-bold">ไม่ต้องสมัครสมาชิก</h2>
          <p className="mt-2 text-sm leading-relaxed text-fg-muted">
            แผนทั้งหมดเก็บอยู่ในลิงก์ ส่งต่อให้เพื่อนได้ทันที แผนที่บันทึกไว้อยู่ในเครื่องคุณเท่านั้น
          </p>
        </Card>
        <Card className="p-5">
          <h2 className="font-display font-bold">AI เลือกได้ แต่แต่งไม่ได้</h2>
          <p className="mt-2 text-sm leading-relaxed text-fg-muted">
            ผู้ช่วย AI (DeepSeek) จัดเรียงแผนจากสถานที่จริงในเว็บเท่านั้น ส่วนงบระบบคิดเอง
            เราส่งเฉพาะรายละเอียดทริปกับข้อความที่คุณพิมพ์ ไม่ส่งตำแหน่งของคุณ
            {STATIC_SITE && ' เว็บบน GitHub Pages ปิดผู้ช่วยนี้ไว้ เพราะไม่มีเซิร์ฟเวอร์ให้เก็บคีย์'}
          </p>
        </Card>
        <Card className="p-5">
          <h2 className="font-display font-bold">ไม่รู้ก็บอกว่าไม่รู้</h2>
          <p className="mt-2 text-sm leading-relaxed text-fg-muted">
            ค่าเข้าที่ไม่มีข้อมูลจะไม่ถูกนับเป็นศูนย์ และงานที่ยังไม่ประกาศวันจะติดป้ายว่ายังไม่ยืนยัน
          </p>
        </Card>
      </div>

      <h2 className="mt-12 text-xl font-semibold">Dataset status</h2>
      {error ? (
        <Card className="mt-4 border-warning/40 bg-warning-soft p-4 text-sm text-warning">{error}</Card>
      ) : (
        meta && (
          <Card className="mt-4 p-5 text-sm text-fg-muted">
            <p>
              {meta.places.toLocaleString('en-US')} places across{' '}
              {meta.provinces.toLocaleString('en-US')} provinces
              {meta.generatedAt ? ` · snapshot built ${new Date(meta.generatedAt).toLocaleString('en-US')}` : ''}
            </p>
            <p className="mt-1.5 text-xs text-fg-subtle">
              Refresh process: <code className="font-mono text-xs">npm run data:refresh</code> —
              re-downloads the sources through the provider layer, normalizes them, and rewrites
              the committed snapshot. See docs/deployment.md.
            </p>
          </Card>
        )
      )}

      <h2 className="mt-12 text-xl font-semibold">Data sources</h2>
      <div className="mt-4 space-y-4">
        {sources.map((source) => (
          <Card key={source.slug} className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <a
                href={source.homepageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-fg hover:text-accent"
              >
                {source.name}
              </a>
              <Badge variant={source.status === 'active' ? 'success' : 'default'}>
                {source.status === 'active' ? 'Integrated' : 'Documented only'}
              </Badge>
            </div>
            <p className="mt-2 text-sm text-fg-muted">{source.attribution}</p>
            <p className="mt-2 text-xs text-fg-subtle">{source.notes}</p>
            <p className="mt-1.5 text-xs text-fg-subtle">
              License: {source.license} · Update cadence: {source.updateFrequency}
              {source.datasetUrl && (
                <>
                  {' · '}
                  <a href={source.datasetUrl} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                    dataset
                  </a>
                </>
              )}
              {source.docsUrl && (
                <>
                  {' · '}
                  <a href={source.docsUrl} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                    documentation
                  </a>
                </>
              )}
            </p>
          </Card>
        ))}
      </div>

      <Separator className="my-10" />

      <h2 className="text-xl font-semibold">Known limitations</h2>
      <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-fg-muted">
        <li>
          • Content reflects the sources at snapshot time; the TAT catalog publishes roughly
          yearly, so details like opening hours can be stale. Each record shows when the source
          last updated it.
        </li>
        <li>
          • Fields the sources do not provide stay unknown — opening hours, admission, and
          coordinates are never guessed.
        </li>
        <li>
          • Place records without coordinates do not appear on the map (they remain searchable in
          Explore).
        </li>
        <li>
          • Map tiles © OpenStreetMap contributors and satellite imagery © Esri, Maxar — used
          under their attribution terms with low-volume demo traffic.
        </li>
        <li>
          • ราคาที่พักเป็นช่วงราคาอ้างอิงที่ผู้ประกอบการแจ้ง ททท. ไม่ใช่ราคาหรือห้องว่างวันนี้ และเว็บไม่มีระบบจอง
        </li>
        <li>
          • รายการงานอัปเดตอัตโนมัติจากปฏิทินกระทรวงวัฒนธรรม, Thailand Festival ของ ททท., ประชาสัมพันธ์จังหวัด, All Thai Event และ Eventpop แต่ไม่ครบทุกงานในไทย งานที่มีแต่ใน Facebook จะไม่เห็น ส่วนเวลาเปิดตลาดเป็นเวลาปกติที่บันทึกไว้ ไม่ได้เช็กสด
          ควรเช็กกับผู้จัดก่อนเดินทาง
        </li>
        <li>
          • ระยะทางในแผนเป็นเส้นตรง ถนนจริงไกลกว่านี้
        </li>
        <li>
          • Place photographs come from Wikimedia Commons by exact-title search; each photo
          credits its author and license on the place page. Places without a matching file
          simply have no photo — we never substitute stock or AI-generated imagery.
        </li>
        <li>
          • Search is keyword-based over names, not semantic. Search infrastructure that could
          support semantic matching later is documented in the repository docs.
        </li>
      </ul>

      <p className="mt-10 text-sm text-fg-muted">
        Built as an engineering portfolio project — the architecture, data-source verification,
        and testing results are documented in the repository under <code className="font-mono text-xs">docs/</code>.
      </p>
      <Link href="/explore" className="mt-4 inline-block text-accent hover:underline">
        Start exploring →
      </Link>
    </div>
  );
}
