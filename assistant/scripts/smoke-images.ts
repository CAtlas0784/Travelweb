// Smoke test: real Commons scoring for three known places (manual run).
import { fetchForPlace, searchTermsFor } from '../src/lib/data-sources/image-search';

async function main() {
  const targets: Array<{ slug: string; nameTh: string; nameEn: string | null }> = [
    { slug: 'mae-wong-national-park', nameTh: 'อุทยานแห่งชาติแม่วงก์', nameEn: 'Mae Wong National Park' },
    {
      slug: 'chanthaboon-waterfront-community',
      nameTh: 'ชุมชนริมน้ำจันทบูร',
      nameEn: 'Chanthaboon Waterfront Community',
    },
    { slug: 'wat-tha-sai', nameTh: 'วัดท่าไทร ท้ายเหมือง', nameEn: 'Tesdhammanava Temple – Wat Tha Sai' },
  ];
  for (const t of targets) {
    const terms = searchTermsFor({ nameTh: t.nameTh, nameEn: t.nameEn });
    console.log('terms:', JSON.stringify(terms));
    const hit = await fetchForPlace({ nameTh: t.nameTh, nameEn: t.nameEn });
    console.log(`${t.slug} → ${hit ? 'HIT: ' + hit.url.slice(0, 70) : 'no relevant image'}`);
    if (hit) console.log(`   credit: ${hit.credit.slice(0, 90)}`);
  }
}
main();
