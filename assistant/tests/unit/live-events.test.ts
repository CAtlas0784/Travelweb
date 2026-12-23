import { describe, expect, it } from 'vitest';
import live from '@/data/events-live.json';
import marketData from '@/data/markets.json';
import { mergeEvents, nameSimilarity } from '@/lib/data-sources/merge-events';
import { isClass, isTradeShow, normalizeEventpop, normalizeMculture, normalizeTatFestival, parseSchemaEvent } from '@/lib/data-sources/providers/live-events';
import { parseArticle, parseHeadline, parseThaiDates } from '@/lib/data-sources/providers/province-news';
import { kindFor } from '@/lib/data-sources/providers/tat-events';
import type { EventRecord, LiveEventsSnapshot } from '@/lib/data-sources/types';
import { clockText, daysText, isOpenAt, parseOsmHours, parseThaiHours, thaiClock } from '@/lib/markets/hours';

const today = '2026-12-23';
const resolve = (name: string) => ({ สิงห์บุรี: 'sing-buri', กรุงเทพมหานคร: 'bangkok', Bangkok: 'bangkok' })[name] ?? null;

describe('Ministry of Culture calendar', () => {
  const row = {
    event_id: '1', event_category: '4', event_start: '2026-12-29 00:00:00', event_end: '2027-01-02 23:00:00',
    event_name_th: 'งานวัดพิกุลทอง', event_detail_th: '&lt;div&gt;งาน &amp;ldquo;ใหญ่&amp;rdquo;&lt;/div&gt;', event_province_id: '8', active: '1',
  };
  it('reads dates, province id and doubly escaped text', () => {
    expect(normalizeMculture({ data: [row] }, today, resolve)[0]).toMatchObject({
      start: '2026-12-29', end: '2027-01-02', provinceSlug: 'sing-buri', descriptionTh: 'งาน “ใหญ่”',
    });
  });
  it('skips finished, year-long, seminar and hidden entries, and rejects a changed format', () => {
    const skip = [{ event_end: '2026-12-22 10:00:00' }, { event_end: '2027-12-04 00:00:00' }, { event_category: '6' }, { active: '0' }];
    for (const over of skip) expect(normalizeMculture({ data: [{ ...row, ...over }] }, today, resolve)).toHaveLength(0);
    expect(() => normalizeMculture({ error: 'x' }, today, resolve)).toThrow();
  });
});

describe('schema.org event pages', () => {
  const page = (over: object) =>
    `<script type="application/ld+json">${JSON.stringify({ '@type': 'Event', name: 'งานทดสอบ', startDate: '2027-01-02', location: { name: 'สนาม', address: { addressRegion: 'สิงห์บุรี' } }, ...over })}</script>`;
  const parse = (over: object) => parseSchemaEvent(page(over), 'https://allthaievent.com/event/5/', today, resolve);
  it('reads an event and treats a missing end date as one day', () => {
    expect(parse({})).toMatchObject({ id: 'ate-5', start: '2027-01-02', end: '2027-01-02', venue: 'สนาม' });
  });
  it('drops cancelled events, trade shows and unknown provinces', () => {
    expect(parse({ eventStatus: 'https://schema.org/EventCancelled' })).toBeNull();
    expect(parse({ name: 'Thai Cargo Expo 2027' })).toBeNull();
    expect(parse({ location: { address: { addressRegion: 'Atlantis' } } })).toBeNull();
    expect(isTradeShow('มหกรรมพืชสวนโลก Expo')).toBe(false);
  });
});

describe('Eventpop', () => {
  const row = { id: 9, title: 'X Concert', url: '', start_at: '2026-12-31T18:30:00+07:00', end_at: '2027-01-01T01:00:00+07:00', location: { province: 'Bangkok' }, price_range: { min: 50000 } };
  it('converts satang and keeps the Thai calendar day', () => {
    expect(normalizeEventpop([row], today, resolve)[0]).toMatchObject({ start: '2026-12-31', priceFrom: 500, kind: 'music', url: 'https://www.eventpop.me/e/9' });
  });
  it('leaves out courses but keeps shows', () => {
    for (const name of ['เวิร์กช็อป AI สำหรับมือใหม่', 'Docker for Developers', 'VET CAMP season 3']) expect(isClass(name)).toBe(true);
    for (const name of ['THAILAND Beer Fest', 'REGGAE RUMBLE FESTIVAL 2027', 'Sound Bath at Dusk']) expect(isClass(name)).toBe(false);
  });
  it('ignores placeholder years, undated and online events', () => {
    const bad = [{ ...row, start_at: '2125-03-21T16:00:00+07:00', end_at: null }, { ...row, start_at: null }, { ...row, location: { kind: 'online', province: 'Bangkok' } }];
    expect(normalizeEventpop(bad, today, resolve)).toHaveLength(0);
  });
});

describe('Thailand Festival', () => {
  const row = { uuid: 'e561a225-23ba-4d28-8ffa-6755c4062119', startDate: '2027-01-04', endDate: '2027-01-14', ticketType: 'free', name: 'งานประเพณีปีใหม่ม้ง', location: 'พบพระ', provinceName: 'สิงห์บุรี (เกาะ ก เกาะ ข)' };
  const read = (over: object) => normalizeTatFestival({ blog: [{ ...row, ...over }] }, today, resolve);
  it('reads an event, ignoring island names after the province', () => {
    expect(read({})[0]).toMatchObject({ provinceSlug: 'sing-buri', start: '2027-01-04', end: '2027-01-14', free: true, kind: 'festival' });
  });
  it('drops finished events, unknown provinces and odd ids, and rejects a changed format', () => {
    for (const over of [{ startDate: '2026-12-01', endDate: '2026-12-22' }, { provinceName: 'Atlantis' }, { uuid: '../x' }]) expect(read(over)).toHaveLength(0);
    expect(() => normalizeTatFestival({ items: [] }, today, resolve)).toThrow();
  });
});

describe('provincial office headlines', () => {
  it('takes the dates from the article when the headline has none', () => {
    const title = 'แล้วมาเที่ยวงานปีใหม่และงานกาชาดจังหวัดกระบี่ ประจำปี 2570 จัดเต็ม 10 วัน 10 คืน';
    const html = '<p>วันที่ 20 ธันวาคม 2569 แถลงข่าว</p><p>จัดขึ้นระหว่างวันที่ 30 ธันวาคม 2569 &ndash; 8 มกราคม 2570 ณ ศาลากลางจังหวัด</p>';
    expect(parseArticle(title, html, today)).toMatchObject({ start: '2026-12-30', end: '2027-01-08' });
    expect(parseArticle(title, '<p>วันที่ 26 ธันวาคม 2569 แถลงข่าว</p>', today)).toBeNull();
    expect(parseArticle('ประชุมเตรียมงานกาชาดจังหวัดกระบี่', html, today)).toBeNull();
  });
  it.each([
    ['✨✨ขอเชิญร่วมงานเทศกาลควายไทยอุทัยธานี ครั้งที่ 15 📍📍ระหว่างวันที่ 16-17 มกราคม 2570 ณ แก้มลิงเขื่อนวังร่มเกล้า จังหวัดอุทัยธานี', 'งานเทศกาลควายไทยอุทัยธานี ครั้งที่ 15', '2027-01-16', '2027-01-17'],
    ['🌈🎈ขอเชิญร่วมงาน Balloon Festival Uthaithani 2026 🌈🎈 📍📍ระหว่างวันที่ 26-27 ธันวาคม 2569 เข้าชมฟรี !! เวลา 12.00-23.00 น. ณ เดอะซีโร่ แคมป์', 'Balloon Festival Uthaithani 2026', '2026-12-26', '2026-12-27'],
    ['วัดศรีสุพรรณเตรียมจัดเทศกาลเครื่องเงินเครื่องเขินเชียงใหม่ ครั้งที่ 9 ชูเสน่ห์หัตถศิลป์ล้านนา ส่งท้ายปีเก่าต้อนรับปีใหม่ 30 ธ.ค. 69 – 1 ม.ค. 70', 'เทศกาลเครื่องเงินเครื่องเขินเชียงใหม่ ครั้งที่ 9', '2026-12-30', '2027-01-01'],
    ['ยโสธร เตรียมเปิดม่าน ประเพณีแห่ดาวคริสต์มาส 2569 เนรมิตอุโมงค์ดาวกว่า 4,000 ดวง สว่างไสวรับศรัทธาทั่วซ่งแย้ 23-25 ธ.ค. นี้', 'ประเพณีแห่ดาวคริสต์มาส 2569', '2026-12-23', '2026-12-25'],
    ['3 จังหวัดกลุ่ม “สนุก” แถลงข่าวจัดใหญ่ “เทศกาลอาหารจังหวัดสนุก” เสิร์ฟของดีพื้นถิ่น 26–28 ธ.ค. นี้ ณ สกลนคร', 'เทศกาลอาหารจังหวัดสนุก', '2026-12-26', '2026-12-28'],
  ])('reads %s', (title, nameTh, start, end) => expect(parseHeadline(title, today, true)).toMatchObject({ nameTh, start, end }));
  it.each([
    'จังหวัดสตูล ปล่อยแถวระดมกวาดล้างอาชญากรรม รับเทศกาลคริสต์มาสและปีใหม่ 2570',
    'ให้บริการดูแลประชาชน ในช่วงเทศกาลปีใหม่ 2570 ระหว่างวันที่ 26 ธันวาคม 2569 ถึงวันที่ 4 มกราคม 2570 ตลอด 24 ชั่วโมง',
    'เที่ยวงานปีใหม่และงานกาชาดจังหวัดกระบี่ ประจำปี 2570 จัดเต็ม 10 วัน 10 คืน',
    'งานวันมรดกโลกห้วยขาแข้ง 1-9 ธันวาคม 2569',
  ])('ignores %s', (title) => expect(parseHeadline(title, today, true)).toBeNull());
  it('does not take a yearless date from an old post for next year', () => {
    const title = 'ขอเชิญเที่ยวงานประเพณีปราสาทเมืองต่ำ 28-30 ธ.ค. นี้';
    expect(parseHeadline(title, today, true)).toMatchObject({ start: '2026-12-28' });
    expect(parseHeadline(title, today, false)).toBeNull();
    expect(parseHeadline(title.replace('ธ.ค.', 'มี.ค.'), today, true)).toBeNull();
  });
  it('reads Thai digits and rejects impossible dates', () => {
    expect(parseThaiDates('๕ มกราคม ๒๕๗๐', today)).toMatchObject({ start: '2027-01-05', end: '2027-01-05' });
    expect(parseThaiDates('31 กุมภาพันธ์ 2570', today)).toBeNull();
  });
});

describe('merging sources', () => {
  const event = (over: Partial<EventRecord>): EventRecord => ({
    id: 'a', nameTh: 'งานประจำปีวัดพิกุลทอง จังหวัดสิงห์บุรี', provinceSlug: 'sing-buri', start: '2026-12-29', end: '2027-01-02', venue: null,
    kind: 'other', url: 'https://a.example/1', sourceName: 'A', free: null, descriptionTh: null, checkedAt: today, ...over,
  });
  it('joins the same event and fills in blanks from the second source', () => {
    const merged = mergeEvents([[event({})], [event({ id: 'b', nameTh: 'งานวัดพิกุลทอง ประจำปี 2569', venue: 'วัด', url: 'https://b.example/2', free: true })]]);
    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({ id: 'a', venue: 'วัด', free: true });
  });
  it('keeps two parties with look-alike names apart, on one day or on two', () => {
    const party = (nameTh: string, start: string, sourceName: string) => event({ nameTh, start, end: start, sourceName, provinceSlug: 'bangkok', url: `https://x/${nameTh}` });
    expect(mergeEvents([[party('4EVE CHRISTMAS PARTY 2026', '2026-12-23', 'E'), party('ATLAS CHRISTMAS PARTY 2026', '2026-12-23', 'E')]])).toHaveLength(2);
    expect(mergeEvents([[party('4EVE CHRISTMAS PARTY 2026', '2026-12-23', 'E')], [party('ATLAS CHRISTMAS PARTY 2026', '2026-12-26', 'F')]])).toHaveLength(2);
  });
  it('keeps different events on the same days apart', () => {
    const countdowns = ['centralwOrld Bangkok Countdown 2027', 'ช่างชุ่ยFEST : เคาท์ดาวน์ 2027', 'เคานต์ดาวน์สวนสันติชัยปราการ', 'SIAM SQUARE COUNTDOWN PARTY 2027', 'ONE BANGKOK COUNTDOWN CELEBRATION 2027', 'Amazing Thailand Countdown 2027', 'WEDNESDAY MERRY HOME ALOOOOOONE', 'Wonders at centralwOrld'];
    expect(mergeEvents([countdowns.map((nameTh, i) => event({ id: String(i), nameTh, provinceSlug: 'bangkok', url: `https://x/${i}` }))])).toHaveLength(8);
    expect(mergeEvents([[event({ nameTh: 'สวดมนต์ข้ามปี', venue: 'วัดเจ็ดยอด' }), event({ nameTh: 'สวดมนต์ข้ามปี', venue: 'วัดพระธาตุดอยสุเทพ', url: 'https://x/2' })]])).toHaveLength(2);
    expect(nameSimilarity('กรุงเทพมาราธอน ครั้งที่ 37', 'บุรีรัมย์ มาราธอน 2027')).toBeLessThan(0.6);
  });
  it('joins differently written names when province and dates are identical', () => {
    const run = (nameTh: string, sourceName: string) => event({ nameTh, sourceName, provinceSlug: 'chon-buri', url: `https://x/${sourceName}` });
    expect(mergeEvents([[run('มหกรรมความบันเทิงส่งท้ายปีเก่า “PATTAYA COUNTDOWN FESTIVAL 2027”', 'A')], [run('พัทยาเคานต์ดาวน์ 2027', 'B')]])).toHaveLength(1);
    expect(mergeEvents([[run('งานบุญเดือนอ้าย ไหว้พระธาตุ', 'A')], [run('เทศกาลแห่ดาวคริสต์มาส', 'B')]])).toHaveLength(2);
  });
  it('labels kinds sensibly', () => {
    expect(kindFor('๑๐๓ ปี แห่งศรัทธาน้อมบูชาหลวงปู่ศุข', null)).not.toBe('food');
    expect(kindFor('Smart Delivery', null)).toBe('other');
    expect(kindFor('KHONKAEN21-2027', null)).toBe('sport');
    expect(kindFor('BURIRAM COUNTDOWN 2027', null)).toBe('countdown');
  });
});

describe('market hours', () => {
  it.each([
    ['ทุกวันเสาร์ 16.00 - 21.00 น.', [6], 960, 1260],
    ['ทุกวันศุกร์-เสาร์ 16.00-23.00 น.', [5, 6], 960, 1380],
    ['วันศุกร์-วันอาทิตย์ 17.00-22.00 น.', [0, 5, 6], 1020, 1320],
    ['เปิดวันจันทร์ พุธ ศุกร์และอาทิตย์ ตั้งแต่เวลา 16.00 - 23.00 น.', [0, 1, 3, 5], 960, 1380],
    ['ทุกวัน 18.00-02.00น.', [0, 1, 2, 3, 4, 5, 6], 1080, 1560],
    ['ทุกวัน เว้นวันจันทร์ 06.00-20.00 น.', [0, 2, 3, 4, 5, 6], 360, 1200],
    ['วันจันทร์และวันพฤหัสบดี  06.00-11.00 น.', [1, 4], 360, 660],
    ['วันจันทร์ 09:00 - 17:00\nวันอังคาร ปิด\nวันพุธ 09:00 - 17:00\nวันศุกร์ 09:00 - 17:00', [1, 3, 5], 540, 1020],
    ['เสาร์-อาทิตย์ และวันหยุดนักขัตฤกษ์ เวลา 08.00 - 15.00 น.', [0, 6], 480, 900],
  ])('reads "%s"', (text, days, open, close) => expect(parseThaiHours(text)).toEqual({ days, open, close }));
  it.each(['ทุกวัน 15.00-21.00 น. วันศุกร์-อาทิตย์แรกของทุกเดือน', 'เสาร์-อาทิตย์ *ขณะนี้ ปิดทำการชั่วคราว*', '17.00-21.00 น.', null])(
    'does not guess from "%s"',
    (text) => expect(parseThaiHours(text)).toBeNull(),
  );
  it('reads OpenStreetMap notation', () => {
    expect(parseOsmHours('Sa-Su 08:00-17:00')).toEqual({ days: [0, 6], open: 480, close: 1020 });
    expect(parseOsmHours('Mo, We, Sa 14:00-20:00')?.days).toEqual([1, 3, 6]);
    expect(parseOsmHours('Mo-Su 18:00-00:00')).toMatchObject({ open: 1080, close: 1440 });
    expect(parseOsmHours('day 8,18,28 07:00-12:00')).toBeNull();
    expect(parseOsmHours('24/7')).toBeNull();
  });
  it('knows what is open, including past midnight', () => {
    const saturday = { days: [6], open: 1080, close: 1560 }; // 18:00–02:00
    expect(isOpenAt(saturday, { day: 6, minutes: 1100 })).toBe(true);
    expect(isOpenAt(saturday, { day: 0, minutes: 60 })).toBe(true);
    expect(isOpenAt(saturday, { day: 0, minutes: 180 })).toBe(false);
    expect(thaiClock(new Date('2026-12-26T18:00:00Z'))).toEqual({ day: 0, minutes: 60 });
    expect(clockText(1560)).toBe('02.00');
    expect(daysText([0, 5, 6])).toBe('ศ.–อา.');
    expect(daysText([1, 4])).toBe('จ. พฤ.');
  });
});

// These two run on the freshly fetched files before the robot commits them.
describe('fetched data', () => {
  it('has complete, linked, correctly dated events', () => {
    const events = Object.values((live as unknown as LiveEventsSnapshot).sources).flatMap((s) => s.events);
    expect(events.length).toBeGreaterThan(20);
    for (const e of events) {
      expect(e.nameTh.length).toBeGreaterThan(1);
      expect(e.url).toMatch(/^https:\/\//);
      expect(e.start <= e.end && /^\d{4}-\d{2}-\d{2}$/.test(e.start)).toBe(true);
      expect(e.provinceSlug).toBeTruthy();
    }
  });
  it('has markets on every weekday', () => {
    for (let day = 0; day < 7; day++) expect(marketData.markets.filter((m) => m.days.includes(day)).length).toBeGreaterThan(5);
  });
});
