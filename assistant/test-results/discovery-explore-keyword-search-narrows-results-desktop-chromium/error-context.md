# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: discovery.spec.ts >> explore >> keyword search narrows results
- Location: tests\e2e\discovery.spec.ts:35:3

# Error details

```
Error: expect(page).toHaveURL(expected) failed

Expected pattern: /search=/
Received string:  "http://localhost:3000/explore"
Timeout: 5000ms

Call log:
  - Expect "toHaveURL" with timeout 5000ms
    13 × locator resolved to <html lang="th" class="NTkGuG_variable h-full antialiased">…</html>
       - unexpected value "http://localhost:3000/explore"

```

```yaml
- banner:
  - link "SiamAtlas หน้าแรก":
    - /url: /
    - text: SiamAtlas
  - navigation "นำทางหลัก":
    - link "สำรวจ":
      - /url: /explore
    - link "ภูมิภาค":
      - /url: /regions
    - link "หมวดหมู่":
      - /url: /categories
    - link "แผนที่":
      - /url: /map
    - link "เกี่ยวกับ":
      - /url: /about
- main:
  - heading "Explore Thailand" [level=1]
  - paragraph: 8,634 places from verified open-data sources.
  - textbox "Search places":
    - /placeholder: ค้นหาสถานที่… / Search places…
    - text: น้ำตก
  - button "…" [disabled]
  - combobox "Category": All categories
  - combobox "Region": All regions
  - combobox "Province": All provinces
  - combobox "Sort": Most complete
  - 'link "เพชรบุรี พันธ์สุข ฟู้ด แอนด์ ฟาร์ม พันธ์สุข ฟู๊ด แอนด์ ฟาร์ม (1000Sook Food and Farm) อาคารสวยๆ ตกแต่งสไตล์อเมริกัน-อิงลิชคันทรี่ สีสันโดดเด่นริมถนนเพชรเกษม สินค้าของร้านพันธ์… ขอบเขต: ขอบเขตประเทศจาก Natural Earth 50m (public domain) ชะอำ 50"':
    - /url: /places/1000sook-food-and-farm
    - text: เพชรบุรี
    - heading "พันธ์สุข ฟู้ด แอนด์ ฟาร์ม" [level=3]
    - paragraph: พันธ์สุข ฟู๊ด แอนด์ ฟาร์ม (1000Sook Food and Farm) อาคารสวยๆ ตกแต่งสไตล์อเมริกัน-อิงลิชคันทรี่ สีสันโดดเด่นริมถนนเพชรเกษม สินค้าของร้านพันธ์…
    - text: "ขอบเขต: ขอบเขตประเทศจาก Natural Earth 50m (public domain) ชะอำ 50"
  - 'link "สงขลา หอดูดาวเฉลิมพระเกียรติ 7 รอบ พระชนมพรรษา สงขลา หอดูดาวที่ก่อตั้งโดยสถาบันวิจัยดาราศาสตร์แห่งชาติ (องค์การมหาชน) เน้นองค์ความรู้ด้านดาราศาสตร์อิสลาม ขอบเขต: ขอบเขตประเทศจาก Natural Earth 50m (public domain) เมืองสงขลา 50"':
    - /url: /places/7
    - text: สงขลา
    - heading "หอดูดาวเฉลิมพระเกียรติ 7 รอบ พระชนมพรรษา สงขลา" [level=3]
    - paragraph: หอดูดาวที่ก่อตั้งโดยสถาบันวิจัยดาราศาสตร์แห่งชาติ (องค์การมหาชน) เน้นองค์ความรู้ด้านดาราศาสตร์อิสลาม
    - text: "ขอบเขต: ขอบเขตประเทศจาก Natural Earth 50m (public domain) เมืองสงขลา 50"
  - 'link "ฉะเชิงเทรา บ้านกระบองเพชรแปดริ้ว สวนกระบองเพชรแปดริ้ว หรือที่หลายๆคนเรียกติดปากว่าสวนลุงแว่น เป็นสวนปลูกแคคตัส ขนาดใหญ่ ทั้งหมดทำในระบบครัวเรือน มีโรงเรียนอยู่ในเขตรั้วบ้าน … ขอบเขต: ขอบเขตประเทศจาก Natural Earth 50m (public domain) เมืองฉะเชิงเทรา 0"':
    - /url: /places/8riewcactushouse
    - text: ฉะเชิงเทรา
    - heading "บ้านกระบองเพชรแปดริ้ว" [level=3]
    - paragraph: สวนกระบองเพชรแปดริ้ว หรือที่หลายๆคนเรียกติดปากว่าสวนลุงแว่น เป็นสวนปลูกแคคตัส ขนาดใหญ่ ทั้งหมดทำในระบบครัวเรือน มีโรงเรียนอยู่ในเขตรั้วบ้าน …
    - text: "ขอบเขต: ขอบเขตประเทศจาก Natural Earth 50m (public domain) เมืองฉะเชิงเทรา 0"
  - 'link "ภูเก็ต โชว์โลมาภูเก็ต ชมการแสดงของปลาโลมา ขอบเขต: ขอบเขตประเทศจาก Natural Earth 50m (public domain) เมืองภูเก็ต 0"':
    - /url: /places/amazing-dolphins-show
    - text: ภูเก็ต
    - heading "โชว์โลมาภูเก็ต" [level=3]
    - paragraph: ชมการแสดงของปลาโลมา
    - text: "ขอบเขต: ขอบเขตประเทศจาก Natural Earth 50m (public domain) เมืองภูเก็ต 0"
  - 'link "นราธิวาส อุทยานแห่งชาติอ่าวมะนาว-เขาตันหยง เนื่องจากพื้นที่อุทยานแห่งชาติอ่าวมะนาว – เขาตันหยง ประกอบด้วยพื้นที่ คือ บริเวณที่ทำการอุทยานแห่งชาติ หรือ ( Head Guater ) ซึ่งมีลักษณะพื้น… ขอบเขต: ขอบเขตประเทศจาก Natural Earth 50m (public domain) เมืองนราธิวาส 0"':
    - /url: /places/ao-manao-khao-tanyong-national-park
    - text: นราธิวาส
    - heading "อุทยานแห่งชาติอ่าวมะนาว-เขาตันหยง" [level=3]
    - paragraph: เนื่องจากพื้นที่อุทยานแห่งชาติอ่าวมะนาว – เขาตันหยง ประกอบด้วยพื้นที่ คือ บริเวณที่ทำการอุทยานแห่งชาติ หรือ ( Head Guater ) ซึ่งมีลักษณะพื้น…
    - text: "ขอบเขต: ขอบเขตประเทศจาก Natural Earth 50m (public domain) เมืองนราธิวาส 0"
  - 'link "ตราด นิเวศน์พิพิธภัณฑ์บ้านอ่าวใหญ่ เป็นหมู่บ้านแห่งหนึ่งตั้งอยู่บนเกาะกูด อยู่ริมทะเล ชาวบ้านส่วนใหญ่มีอาชีพทำประมง และเกษตรกรรม ที่ยังคงวิถีการใฃ้ฃีวิตแบบดั้งเดิมอยู่ บริเวณห… ขอบเขต: ขอบเขตประเทศจาก Natural Earth 50m (public domain) เกาะกูด 0"':
    - /url: /places/ao-yai-eco-museam
    - text: ตราด
    - heading "นิเวศน์พิพิธภัณฑ์บ้านอ่าวใหญ่" [level=3]
    - paragraph: เป็นหมู่บ้านแห่งหนึ่งตั้งอยู่บนเกาะกูด อยู่ริมทะเล ชาวบ้านส่วนใหญ่มีอาชีพทำประมง และเกษตรกรรม ที่ยังคงวิถีการใฃ้ฃีวิตแบบดั้งเดิมอยู่ บริเวณห…
    - text: "ขอบเขต: ขอบเขตประเทศจาก Natural Earth 50m (public domain) เกาะกูด 0"
  - 'link "นครศรีธรรมราช อารยาเคลย์แอนด์คราฟท์ อารยาเคลย์แอนด์คราฟท์ เป็นหัตถกรรมเซรามิคคุณภาพดีฝีมือประณีต ก่อตั้งขึ้นเมื่อ พ.ศ. 2540 มีสินค้าหลากหลาย เซรามิคของเราใช้สำหรับตกแต่งบ้าน โร… ขอบเขต: ขอบเขตประเทศจาก Natural Earth 50m (public domain) พรหมคีรี 0"':
    - /url: /places/araya-clay-and-craft
    - text: นครศรีธรรมราช
    - heading "อารยาเคลย์แอนด์คราฟท์" [level=3]
    - paragraph: อารยาเคลย์แอนด์คราฟท์ เป็นหัตถกรรมเซรามิคคุณภาพดีฝีมือประณีต ก่อตั้งขึ้นเมื่อ พ.ศ. 2540 มีสินค้าหลากหลาย เซรามิคของเราใช้สำหรับตกแต่งบ้าน โร…
    - text: "ขอบเขต: ขอบเขตประเทศจาก Natural Earth 50m (public domain) พรหมคีรี 0"
  - 'link "ตาก อโรคยาศาลโป่งคำราม อโรคยาศาลโป่งคำราม หรือ บ่อน้ำแร่โป่งคำราม ตั้งอยู่ที่บ้านน้ำดิบ ตำบลแม่กาษา จังหวัดตาก ซึ่งในบ้านแม่กาษา นอกจากจะมี น้ำพุร้อนแม่กาษา ซึ่งเป… ขอบเขต: ขอบเขตประเทศจาก Natural Earth 50m (public domain) แม่สอด 0"':
    - /url: /places/arokya-san-pong-khamram
    - text: ตาก
    - heading "อโรคยาศาลโป่งคำราม" [level=3]
    - paragraph: อโรคยาศาลโป่งคำราม หรือ บ่อน้ำแร่โป่งคำราม ตั้งอยู่ที่บ้านน้ำดิบ ตำบลแม่กาษา จังหวัดตาก ซึ่งในบ้านแม่กาษา นอกจากจะมี น้ำพุร้อนแม่กาษา ซึ่งเป…
    - text: "ขอบเขต: ขอบเขตประเทศจาก Natural Earth 50m (public domain) แม่สอด 0"
  - 'link "เชียงใหม่ อาร์ต อิน พาราไดซ์ เชียงใหม่ Art in Paradise: Illusion Art Museum จิตรกรรม 3 มิติ แห่งแรกในเชียงใหม่ ก่อตั้งโดย คุณ จาง คยู ซอก (Mr. Jang Kyu Suk) ชาวเกาหลีใต้ สร้างสรรค… ขอบเขต: ขอบเขตประเทศจาก Natural Earth 50m (public domain) เมืองเชียงใหม่ 260"':
    - /url: /places/art-in-paradise-chiang-mai
    - text: เชียงใหม่
    - heading "อาร์ต อิน พาราไดซ์ เชียงใหม่" [level=3]
    - paragraph: "Art in Paradise: Illusion Art Museum จิตรกรรม 3 มิติ แห่งแรกในเชียงใหม่ ก่อตั้งโดย คุณ จาง คยู ซอก (Mr. Jang Kyu Suk) ชาวเกาหลีใต้ สร้างสรรค…"
    - text: "ขอบเขต: ขอบเขตประเทศจาก Natural Earth 50m (public domain) เมืองเชียงใหม่ 260"
  - 'link "พระนครศรีอยุธยา พิพิธภัณฑ์ศิลป์แผ่นดิน เป็นสถานที่จัดแสดงนิทรรศการงานฝีมือช่างของสถาบันสิริกิติ์ สวนจิตรดา และผลงานศิลปหัตถกรรมของมูลนิธิส่งเสริมศิลปาชีพ ในสมเด็จพระนางเจ้าสิริกิต… ขอบเขต: ขอบเขตประเทศจาก Natural Earth 50m (public domain) บางปะอิน 150"':
    - /url: /places/arts-of-the-kingdom
    - text: พระนครศรีอยุธยา
    - heading "พิพิธภัณฑ์ศิลป์แผ่นดิน" [level=3]
    - paragraph: เป็นสถานที่จัดแสดงนิทรรศการงานฝีมือช่างของสถาบันสิริกิติ์ สวนจิตรดา และผลงานศิลปหัตถกรรมของมูลนิธิส่งเสริมศิลปาชีพ ในสมเด็จพระนางเจ้าสิริกิต…
    - text: "ขอบเขต: ขอบเขตประเทศจาก Natural Earth 50m (public domain) บางปะอิน 150"
  - 'link "ราชบุรี บ้านแก้วสมุนไพร เรียนรู้การแปรรูปสมุนไพร สปากลางสวนมะพร้าวน้ำหอม ปั่นจักรยานเที่ยวชมวิถีชาวสวนผลไม้ยกร่องแบบจีน ชิมขนมเทียนแก้วสมุนไพร อาหารวัฒนธรรมจีนแสนอร… ขอบเขต: ขอบเขตประเทศจาก Natural Earth 50m (public domain) ดำเนินสะดวก 0"':
    - /url: /places/baankaew-herbs
    - text: ราชบุรี
    - heading "บ้านแก้วสมุนไพร" [level=3]
    - paragraph: เรียนรู้การแปรรูปสมุนไพร สปากลางสวนมะพร้าวน้ำหอม ปั่นจักรยานเที่ยวชมวิถีชาวสวนผลไม้ยกร่องแบบจีน ชิมขนมเทียนแก้วสมุนไพร อาหารวัฒนธรรมจีนแสนอร…
    - text: "ขอบเขต: ขอบเขตประเทศจาก Natural Earth 50m (public domain) ดำเนินสะดวก 0"
  - 'link "เชียงใหม่ โครงการบ้านข้างวัด แหล่งช้อปปิงสไตล์พื้นเมืองตามแนวความคิดที่ต้องการสร้างชุมชนที่มีวิถีชีวิตและปฏิสัมพันธ์ของคนในชุมชนคล้ายกับการอยู่ร่วมกันของผู้คนในสมัยก่อน … ขอบเขต: ขอบเขตประเทศจาก Natural Earth 50m (public domain) เมืองเชียงใหม่ 0"':
    - /url: /places/baan-kang-wat
    - text: เชียงใหม่
    - heading "โครงการบ้านข้างวัด" [level=3]
    - paragraph: แหล่งช้อปปิงสไตล์พื้นเมืองตามแนวความคิดที่ต้องการสร้างชุมชนที่มีวิถีชีวิตและปฏิสัมพันธ์ของคนในชุมชนคล้ายกับการอยู่ร่วมกันของผู้คนในสมัยก่อน …
    - text: "ขอบเขต: ขอบเขตประเทศจาก Natural Earth 50m (public domain) เมืองเชียงใหม่ 0"
  - navigation "Pagination":
    - text: Page 1 of 720
    - link "Next":
      - /url: /explore?page=2
- contentinfo:
  - paragraph: SiamAtlas
  - paragraph: แผนที่เดินทางของทั้งประเทศจากข้อมูลเปิดที่ตรวจสอบแล้ว — ทุกจุดใช้พิกัดจริง ทุกรายการระบุแหล่งที่มา
  - paragraph: แหล่งข้อมูล
  - list:
    - listitem: การท่องเที่ยวแห่งประเทศไทย — Open Data Catalog
    - listitem: Thailand Geography JSON (MIT)
    - listitem:
      - link "แหล่งที่มาและข้อจำกัดฉบับเต็ม":
        - /url: /about
  - paragraph: โครงการ
  - list:
    - listitem:
      - link "สถานะระบบ":
        - /url: /api/health
    - listitem: ข้อมูลที่ไม่รู้แสดงว่าไม่รู้ — ไม่มีการเดาค่าใด ๆ
  - text: แผนที่ระบุตำแหน่ง ใช้ข้อมูล © OpenStreetMap contributors · ขอบเขตประเทศจาก Natural Earth 50m (public domain) ชื่อโครงการชั่วคราว “SiamAtlas” · สร้างด้วย Next.js และข้อมูลเปิด · ไม่มีฐานข้อมูล ไม่มีบัญชีผู้ใช้ ไม่มี AI
- alert
```

# Test source

```ts
  1   | import { expect, test } from '@playwright/test';
  2   | 
  3   | test.describe('homepage', () => {
  4   |   test('renders nationwide stats from the real dataset', async ({ page }) => {
  5   |     await page.goto('/');
  6   |     await expect(page.getByRole('heading', { level: 1 })).toContainText('แผนที่เดินทาง');
  7   |     // Real counts from the snapshot — the exact figure is dataset-dependent,
  8   |     // so assert the shape rather than a hardcoded number.
  9   |     await expect(page.getByText(/แห่ง/).first()).toBeVisible();
  10  |     await expect(page.getByText(/จังหวัด/).first()).toBeVisible();
  11  |   });
  12  | 
  13  |   test('shows no setup-error banner when data exists', async ({ page }) => {
  14  |     await page.goto('/');
  15  |     await expect(page.getByText('ยังไม่มีข้อมูลในระบบ')).toHaveCount(0);
  16  |   });
  17  | 
  18  |   test('links to explore and regions work', async ({ page }) => {
  19  |     await page.goto('/');
  20  |     await page.getByRole('link', { name: 'เรียงตามวันตรวจสอบ →' }).click();
  21  |     await expect(page).toHaveURL(/\/explore/);
  22  |   });
  23  | });
  24  | 
  25  | test.describe('explore', () => {
  26  |   test('lists places with cards', async ({ page }) => {
  27  |     await page.goto('/explore');
  28  |     await expect(page.getByRole('heading', { level: 1 })).toContainText('Explore Thailand');
  29  |     const cards = page.locator('a[href^="/places/"]');
  30  |     await expect(cards.first()).toBeVisible();
  31  |     const count = await cards.count();
  32  |     expect(count).toBeGreaterThan(4);
  33  |   });
  34  | 
  35  |   test('keyword search narrows results', async ({ page }) => {
  36  |     await page.goto('/explore');
  37  |     await page.getByLabel('Search places').fill('น้ำตก');
  38  |     await page.getByRole('button', { name: 'Search' }).click();
> 39  |     await expect(page).toHaveURL(/search=/);
      |                        ^ Error: expect(page).toHaveURL(expected) failed
  40  |     await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  41  |     // Results still render as place cards.
  42  |     await expect(page.locator('a[href^="/places/"]').first()).toBeVisible();
  43  |   });
  44  | 
  45  |   test('pagination controls appear', async ({ page }) => {
  46  |     await page.goto('/explore');
  47  |     await expect(page.getByText(/Page 1 of \d+/)).toBeVisible();
  48  |   });
  49  | });
  50  | 
  51  | test.describe('place detail', () => {
  52  |   test('renders name, info table, and source attribution', async ({ page }) => {
  53  |     // Pick the first place slug from the API instead of hardcoding.
  54  |     const response = await page.request.get('/api/places?pageSize=1');
  55  |     const data = await response.json();
  56  |     const slug = data.places[0].slug as string;
  57  |     expect(slug).toBeTruthy();
  58  | 
  59  |     await page.goto(`/places/${slug}`);
  60  |     await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  61  |     await expect(page.getByText('ข้อมูลใช้งานจริง')).toBeVisible();
  62  |     await expect(page.getByText('แหล่งที่มาของข้อมูล')).toBeVisible();
  63  |     await expect(page.getByText(/สิทธิ์ใช้งาน: Open Data Common/)).toBeVisible();
  64  |   });
  65  | 
  66  |   test('unknown slug renders the not-found page', async ({ page }) => {
  67  |     await page.goto('/places/this-does-not-exist-xyz');
  68  |     await expect(page.getByText('ไม่พบหน้านี้บนแผนที่')).toBeVisible();
  69  |   });
  70  | });
  71  | 
  72  | test.describe('search', () => {
  73  |   test('finds Thai and English keywords', async ({ page }) => {
  74  |     await page.goto('/search');
  75  |     await page.getByLabel('Search term').fill('waterfall');
  76  |     await page.getByRole('button', { name: 'Search' }).click();
  77  |     await expect(page.getByText(/results for/)).toBeVisible();
  78  |   });
  79  | 
  80  |   test('empty query shows the prompt state', async ({ page }) => {
  81  |     await page.goto('/search');
  82  |     await expect(page.getByText('Type a keyword above')).toBeVisible();
  83  |   });
  84  | });
  85  | 
  86  | test.describe('regions & provinces', () => {
  87  |   test('regions page lists all six regions', async ({ page }) => {
  88  |     await page.goto('/regions');
  89  |     for (const region of ['North', 'Central', 'Northeast', 'East', 'West', 'South']) {
  90  |       await expect(page.getByText(region, { exact: true }).first()).toBeVisible();
  91  |     }
  92  |   });
  93  | 
  94  |   test('province page shows districts and places', async ({ page }) => {
  95  |     await page.goto('/provinces/uthai-thani');
  96  |     await expect(page.getByRole('heading', { level: 1 })).toContainText('อุทัยธานี');
  97  |     await expect(page.getByText(/Districts \(\d+\)/)).toBeVisible();
  98  |   });
  99  | });
  100 | 
  101 | test.describe('api', () => {
  102 |   test('health reports ok with snapshot stats', async ({ request }) => {
  103 |     const response = await request.get('/api/health');
  104 |     expect(response.status()).toBe(200);
  105 |     const body = await response.json();
  106 |     expect(body.status).toBe('ok');
  107 |     expect(body.dataSnapshot).toBe('ok');
  108 |     expect(body.snapshot.places).toBeGreaterThan(5000);
  109 |   });
  110 | 
  111 |   test('places API rejects out-of-bounds pagination with a structured error', async ({ request }) => {
  112 |     const response = await request.get('/api/places?pageSize=500');
  113 |     expect(response.status()).toBe(400);
  114 |     const body = await response.json();
  115 |     expect(body.error.code).toBe('validation');
  116 |   });
  117 | 
  118 |   test('unknown place slug returns structured 404', async ({ request }) => {
  119 |     const response = await request.get('/api/places/no-such-slug');
  120 |     expect(response.status()).toBe(404);
  121 |     const body = await response.json();
  122 |     expect(body.error.code).toBe('not_found');
  123 |   });
  124 | });
  125 | 
  126 | test.describe('responsive', () => {
  127 |   test('mobile menu opens and navigates', async ({ page }) => {
  128 |     await page.setViewportSize({ width: 390, height: 844 });
  129 |     await page.goto('/');
  130 |     await page.getByLabel('เปิดเมนู').click();
  131 |     await page.getByRole('navigation', { name: 'นำทางบนมือถือ' }).getByRole('link', { name: 'แผนที่' }).click();
  132 |     await expect(page).toHaveURL(/\/map/);
  133 |   });
  134 | });
  135 | 
```