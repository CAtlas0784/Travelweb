# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: discovery.spec.ts >> homepage >> links to explore and regions work
- Location: tests\e2e\discovery.spec.ts:18:3

# Error details

```
Error: expect(page).toHaveURL(expected) failed

Expected pattern: /\/explore/
Received string:  "http://localhost:3000/"
Timeout: 5000ms

Call log:
  - Expect "toHaveURL" with timeout 5000ms
    12 × locator resolved to <html lang="th" class="NTkGuG_variable h-full antialiased">…</html>
       - unexpected value "http://localhost:3000/"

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
  - img "แผนที่เดินเรือประเทศไทย ประดับจุดสถานที่ที่ตรวจแล้วทุกจุดใช้พิกัดจริง":
    - text: 6°N 8°N 10°N 12°N 14°N 16°N 18°N 20°N 98°E 100°E 102°E 104°E
    - link "พันธ์สุข ฟู้ด แอนด์ ฟาร์ม":
      - /url: /places/1000sook-food-and-farm
    - link "หอดูดาวเฉลิมพระเกียรติ 7 รอบ พระชนมพรรษา สงขลา":
      - /url: /places/7
    - link "บ้านกระบองเพชรแปดริ้ว":
      - /url: /places/8riewcactushouse
    - link "โชว์โลมาภูเก็ต":
      - /url: /places/amazing-dolphins-show
    - link "อุทยานแห่งชาติอ่าวมะนาว-เขาตันหยง":
      - /url: /places/ao-manao-khao-tanyong-national-park
    - link "นิเวศน์พิพิธภัณฑ์บ้านอ่าวใหญ่":
      - /url: /places/ao-yai-eco-museam
    - link "อารยาเคลย์แอนด์คราฟท์":
      - /url: /places/araya-clay-and-craft
    - link "อโรคยาศาลโป่งคำราม":
      - /url: /places/arokya-san-pong-khamram
    - link "อาร์ต อิน พาราไดซ์ เชียงใหม่":
      - /url: /places/art-in-paradise-chiang-mai
    - link "พิพิธภัณฑ์ศิลป์แผ่นดิน":
      - /url: /places/arts-of-the-kingdom
    - link "บ้านแก้วสมุนไพร":
      - /url: /places/baankaew-herbs
    - link "โครงการบ้านข้างวัด":
      - /url: /places/baan-kang-wat
    - link "พิพิธภัณฑสถานแห่งชาติบ้านเก่า":
      - /url: /places/baan-kao-national-museum
    - link "บ้านไร่ ไออรุณ":
      - /url: /places/baan-rai-i-arun
    - link "บ้านท่าฉลอม":
      - /url: /places/baanthachalom
    - link "บอลลูน แอดเวนเจอร์ ไทยแลนด์ เชียงใหม่":
      - /url: /places/balloon-adventure-thailand
    - link "บ้านบาตูฆอ":
      - /url: /places/banbatuqa
    - link "มัสยิดบ้านดาโต๊ะ":
      - /url: /places/ban-dato-or-dato-mosque
    - link "ตลาดน้ำวัดบางกระเจ็ด":
      - /url: /places/bang-krachet-floating-market
    - link "ชุมชนท่องเที่ยวบางปู":
      - /url: /places/bangpu-community
    - link "วิสาหกิจชุมชนกลุ่มแม่บ้านเกษตรกรบางหวานพัฒนา":
      - /url: /places/bang-whaan-phatthana-housewives-farmers-group-community-enterprise
    - link "กลุ่มวิสาหกิจท่องเที่ยวบ้านห้วยแร้ง":
      - /url: /places/ban-huay-raeng-tourism-enterprise
    - link "ผลิตภัณฑ์กะลามะพร้าวบ้านควนขนุน":
      - /url: /places/ban-khuan-khanun-coconut-shell-product
    - link "บ้านโละโค๊ะ":
      - /url: /places/ban-lo-ko
    - link "บ้านโป่งวันวาน":
      - /url: /places/banpong-one-wan
    - link "ศูนย์การเรียนรู้ภูมิปัญญาท้องถิ่นขนมจีนประโดก":
      - /url: /places/ban-pra-dok
    - link "สวนลุงฉัตร":
      - /url: /places/bansuanlungchat
    - link "ชุมชนท่องเที่ยวนบ้านท่าข้ามควาย":
      - /url: /places/ban-tha-kwam-kwai-community
    - link "พิพิธภัณฑ์เบญญารัญ":
      - /url: /places/benyaran-musuem
    - link "บียอนด์ สกายวอร์ค นางชี":
      - /url: /places/beyond-sky-walk
    - link "ภูมิใจ๋ คอฟฟี่ ฟาร์ม":
      - /url: /places/bhumjai-coffee-farm
    - link "อุทยานแห่งชาติเทือกเขาบูโด-สุไหงปาดี":
      - /url: /places/budo-sungaipadi-national-park
    - link "ศูนย์พัฒนาการจัดการสัตว์ป่าบึงฉวาก":
      - /url: /places/bueng-cha-wak-wild-life-management-center
    - link "สถานแสดงพันธุ์สัตว์น้ำ บึงฉวากเฉลิมพระเกียรติ":
      - /url: /places/buengchawark-underwater-sea-paradisea
    - link "บึงละหาน":
      - /url: /places/bueng-lahan
    - link "บุรีรัมย์คาสเซิล":
      - /url: /places/buriram-castle
    - link "คาเมล รีพับบลิค":
      - /url: /places/camel-republic
    - link "มัสยิดกลางสงขลา":
      - /url: /places/central-mosque-of-songkhla
    - link "น้ำพุร้อนแจ้ซ้อน ลำปาง":
      - /url: /places/chae-son-national-park-2
    - link "พิพิธภัณฑสถานแห่งชาติชัยนาทมุนี":
      - /url: /places/chainat-muni-national-museum
    - link "น้ำตกจำปาทอง":
      - /url: /places/champa-thong-waterfall
    - link "ช้างเผือกฟาร์ม ดำเนินสะดวก":
      - /url: /places/chang-puak-farm-damnoensaduak
    - link "พิพิธภัณฑสถานแห่งชาติจันทรเกษม":
      - /url: /places/chantarakasem-national-museum
    - link "สุสานเจ้าแม่ลิ้มกอเหนี่ยว":
      - /url: /places/chaomae-lim-ko-niao-graveyard
    - link "Sky walk เชียงคาน":
      - /url: /places/chiang-khan-skywalk
    - link "เชียงราย แอดเวนเจอร์ พอยท์":
      - /url: /places/chiangrai-adventure-point
    - link "อุทยาน 100 ปี จุฬาลงกรณ์มหาวิทยาลัย":
      - /url: /places/chulalongkorn-university-centenary-park
    - link "สวนโกโก้":
      - /url: /places/cocoa-valley-resort
    - link "ชุมชนริมน้ำจันทบูร":
      - /url: /places/chanthaboon-waterfront-community
    - link "วิสาหกิจท่องเที่ยวโดยชุมชนบ้านไร่สะท้อนถ้ำรงค์":
      - /url: /places/ban-rai-sathon-thamrong-community-based-tourism-enterprise
    - link "เมืองเก่าอุทัยธานี":
      - /url: /places/uthai-thani-old-town
    - link "เขาช่องลม":
      - /url: /places/tat-20250620152606001
    - link "ชุมชนเกาะยาวน้อย":
      - /url: /places/koh-yao-yai-village
    - link "เล็ทส์ รีแลกซ์ โบ้ท ลากูน ภูเก็ต":
      - /url: /places/let-s-relax-boat-lagoon-phuket
    - link "น้ำพุร้อนเค็มคลองท่อม":
      - /url: /places/saline-hot-spring-khlong-thom
    - link "อุโมงค์ป่าไผ่ วัดจุฬาภรณ์วนาราม":
      - /url: /places/tat-20250620150609001
    - link "หมู่บ้านท่องเที่ยวไหมสนวนนอก":
      - /url: /places/ban-sanuan-nok-community
    - link "วิสาหกิจชุมชนท่องเที่ยวเกาะหมาก":
      - /url: /places/koh-mak-community-tourism-enterprise
    - link "หมู่บ้านแม่กำปอง":
      - /url: /places/mae-kampong-village
    - link "สวนสุภัทราแลนด์":
      - /url: /places/suphattraland
    - link "เวียงภูเพียงแช่แห้ง":
      - /url: /places/wiang-phu-phiang-chae-haeng
    - link "สวนน้ำ วานา นาวา วอเตอร์ จังเกิ้ล":
      - /url: /places/vana-nava-water-jungle
    - link "ชุมชนย่านเมืองเก่าริมน้ำเพชรบุรี":
      - /url: /places/phetchaburi-waterfront-community
    - link "ชุมชนย่านเมืองเก่าริมน้ำเพชรบุรี":
      - /url: /places/phetchaburi-waterfront-community-2
    - link "วัดประยุรวงศาวาสวรวิหาร":
      - /url: /places/wat-prayurawongsawat-worawihan
    - link "วิสาหกิจชุมชนท่องเที่ยวบ้านทะเลน้อยระยองฮิ":
      - /url: /places/thale-noi-rayonghe-community-based-tourism-enterprise
    - link "วิสาหกิจชุมชนท่องเที่ยวชุมชนตำบลม่วงกลวง":
      - /url: /places/muang-kluang-community-tourism-enterprise
    - link "วิสาหกิจชุมชนกลุ่มท่องเที่ยวเชิงเกษตรและวัฒนธรรมบ้านวังหว้า":
      - /url: /places/ban-wang-wa-agricultural-and-cultural-tourism-community
    - link "มหานคร สกายวอล์ค":
      - /url: /places/mahanakhon-skywalk
    - link "ถ้ำเล สเตโกดอน":
      - /url: /places/le-stegodon-cave
    - link "ถ้ำเล สเตโกดอน":
      - /url: /places/le-stegodon-cave-2
    - link "ชุมชนท่องเที่ยวบ้านมุงเหนือ":
      - /url: /places/ban-mung-nuea-tourism-community
    - link "หอโบราณคดีเพ็ชรบูรณ์อินทราชัย":
      - /url: /places/tat-20250613102328001
    - link "อุทยานแห่งชาติน้ำตกพาเจริญ":
      - /url: /places/tat-20250613093028001
    - link "วิสาหกิจชุมชนริเช่ฟาร์ม":
      - /url: /places/tat-20230313154302001
    - link "ชุมชนตลาดโรงพักเก่าสรรพยา":
      - /url: /places/tat-20210217154911698126
    - link "พระพุทธทวารวดีศรีปราจีน สิรินธรโลกนาถ":
      - /url: /places/tat-20160907164843087150
    - link "วัดมณีวงศ์":
      - /url: /places/wat-maneewong
    - link "วิสาหกิจชุมชนกลุ่มโฮมสเตย์บ้านนาต้นจั่น":
      - /url: /places/tat-2015061510392916813
    - link "พุทธอุทยานมาฆบูชาอนุสรณ์":
      - /url: /places/makha-bucha-buddhist-memorial-park
    - link "อุทยานพระพิฆเนศ":
      - /url: /places/ganesha-park
    - link "อุทยานแห่งชาติดอยสอยมาลัย ไม้กลายเป็นหิน":
      - /url: /places/tat-2010120911214113976
    - link "เขื่อนขุนด่านปราการชล":
      - /url: /places/khun-dan-prakan-chon-dam
    - link "น้ำตกสาริกา":
      - /url: /places/sarika-waterfall
    - link "ศูนย์ประวัติศาสตร์ช่องเขาขาด":
      - /url: /places/tat-2010051822462956
    - link "น้ำตกนางรอง":
      - /url: /places/nang-rong-waterfall
    - link "อุทยานแห่งชาติเอราวัณ":
      - /url: /places/tat-201005182246293153
    - link "อุทยานแห่งชาติเขื่อนศรีนครินทร์":
      - /url: /places/tat-201005182246293134
    - link "อุทยานแห่งชาติตากสินมหาราช":
      - /url: /places/tat-201005182246292552
    - link "อุทยานแห่งชาติแม่วงก์":
      - /url: /places/tat-201005182246292291
    - link "อุทยานแห่งชาติคลองลาน":
      - /url: /places/tat-201005182246292202
    - link "อุทยานแห่งชาติน้ำตกเจ็ดสาวน้อย":
      - /url: /places/tat-201005182246291985
    - link "อุทยานแห่งชาติปางสีดา":
      - /url: /places/tat-201005182246291245
    - link "เรด เมาท์เทิน กอล์ฟ คลับ":
      - /url: /places/red-mountain-golf-club-phuket
    - link "อุทยานแห่งชาติธารโบกขรณี":
      - /url: /places/than-bok-khorani-national-park
    - link "อุทยานแห่งชาติน้ำตกพลิ้ว":
      - /url: /places/tat-20250612135933001
    - text: พันธ์สุข ฟู้ด แอน… หอดูดาวเฉลิมพระเก… บ้านกระบองเพชรแปด… โชว์โลมาภูเก็ต อุทยานแห่งชาติอ่า… นิเวศน์พิพิธภัณฑ์… N 0 ··· 200 km (ประมาณ)
  - heading "แผนที่เดินทาง ของทั้งประเทศ ตรวจแล้วทุกรายการ" [level=1]
  - paragraph: 8,634 สถานที่จริงจากข้อมูลเปิด ททท. — ทุกจุดบนแผนที่ใช้พิกัดจริงจากบันทึกต้นทาง ระบุแหล่งที่มา วันตรวจสอบ และสิทธิ์การใช้งาน
  - search:
    - text: ค้นหาสถานที่ จังหวัด หรือหมวดหมู่
    - searchbox "ค้นหาสถานที่ จังหวัด หรือหมวดหมู่"
    - button "ค้นหา"
  - paragraph: ดัชนีจังหวัดที่มีรายการมากที่สุด
  - list:
    - listitem:
      - text: "01"
      - link "กรุงเทพมหานคร":
        - /url: /provinces/bangkok
      - text: 626 Central
    - listitem:
      - text: "02"
      - link "เชียงใหม่":
        - /url: /provinces/chiang-mai
      - text: 551 North
    - listitem:
      - text: "03"
      - link "เชียงราย":
        - /url: /provinces/chiang-rai
      - text: 256 North
    - listitem:
      - text: "04"
      - link "นครราชสีมา":
        - /url: /provinces/nakhon-ratchasima
      - text: 233 Northeast
    - listitem:
      - text: "05"
      - link "กาญจนบุรี":
        - /url: /provinces/kanchanaburi
      - text: 226 West
  - text: 8,634 สถานที่จริง 77 จังหวัด 3 หมวดหมู่ 2 แหล่งข้อมูล (ททท. Open Data · Natural Earth) © OpenStreetMap contributors · Natural Earth 50m (public domain)
  - heading "อัปเดตล่าสุดจากแหล่งข้อมูล" [level=2]
  - link "เรียงตามวันตรวจสอบ →":
    - /url: /explore?sort=newest
  - 'link "ชุมชนริมน้ำจันทบูร ชุมชนริมน้ำจันทบูร เป็นชุมชนเก่าแก่ที่ตั้งอยู่ในจังหวัดจันทบุรี มีความสำคัญทางประวัติศาสตร์และวัฒนธรรมของภาคตะวันออกของประเทศไทย ด้วยบรรยากา… ขอบเขต: ขอบเขตประเทศจาก Natural Earth 50m (public domain) เมืองจันทบุรี"':
    - /url: /places/chanthaboon-waterfront-community
    - heading "ชุมชนริมน้ำจันทบูร" [level=3]
    - paragraph: ชุมชนริมน้ำจันทบูร เป็นชุมชนเก่าแก่ที่ตั้งอยู่ในจังหวัดจันทบุรี มีความสำคัญทางประวัติศาสตร์และวัฒนธรรมของภาคตะวันออกของประเทศไทย ด้วยบรรยากา…
    - text: "ขอบเขต: ขอบเขตประเทศจาก Natural Earth 50m (public domain) เมืองจันทบุรี"
  - 'link "วิสาหกิจท่องเที่ยวโดยชุมชนบ้านไร่สะท้อนถ้ำรงค์ วิสาหกิจท่องเที่ยวโดยชุมชนบ้านไร่สะท้อนถ้ำรงค์ เป็นชุมชนที่มีเอกลักษณ์โดดเด่นในเรื่องของการใช้ประโยชน์จากต้นตาลและภูมิปัญญาท้องถิ่นที่ถ่ายทอ… ขอบเขต: ขอบเขตประเทศจาก Natural Earth 50m (public domain) บ้านลาด"':
    - /url: /places/ban-rai-sathon-thamrong-community-based-tourism-enterprise
    - heading "วิสาหกิจท่องเที่ยวโดยชุมชนบ้านไร่สะท้อนถ้ำรงค์" [level=3]
    - paragraph: วิสาหกิจท่องเที่ยวโดยชุมชนบ้านไร่สะท้อนถ้ำรงค์ เป็นชุมชนที่มีเอกลักษณ์โดดเด่นในเรื่องของการใช้ประโยชน์จากต้นตาลและภูมิปัญญาท้องถิ่นที่ถ่ายทอ…
    - text: "ขอบเขต: ขอบเขตประเทศจาก Natural Earth 50m (public domain) บ้านลาด"
  - 'link "เมืองเก่าอุทัยธานี เมืองเก่าอุทัยธานี เป็นย่านชุมชนเก่าแก่ริมฝั่งแม่น้ำสะแกกรัง ตั้งอยู่ในเขตเทศบาลเมืองอุทัยธานี จังหวัดอุทัยธานี มีประวัติศาสตร์ยาวนานและยังค… ขอบเขต: ขอบเขตประเทศจาก Natural Earth 50m (public domain) เมืองอุทัยธานี"':
    - /url: /places/uthai-thani-old-town
    - heading "เมืองเก่าอุทัยธานี" [level=3]
    - paragraph: เมืองเก่าอุทัยธานี เป็นย่านชุมชนเก่าแก่ริมฝั่งแม่น้ำสะแกกรัง ตั้งอยู่ในเขตเทศบาลเมืองอุทัยธานี จังหวัดอุทัยธานี มีประวัติศาสตร์ยาวนานและยังค…
    - text: "ขอบเขต: ขอบเขตประเทศจาก Natural Earth 50m (public domain) เมืองอุทัยธานี"
  - 'link "เขาช่องลม เป็นช่องแคบบริเวณขุนเขา ชวนตื่นตาด้วยแนวเขาสลับซ้อนเขียวขจีปกคลุมทุ่งหญ้า โดยเฉพาะในฤดูฝน กิจกรรมท่องเที่ยวเริ่มด้วยการนั่งเรือไปยังต้นน้ำ เ… ขอบเขต: ขอบเขตประเทศจาก Natural Earth 50m (public domain) เมืองนครนายก"':
    - /url: /places/tat-20250620152606001
    - heading "เขาช่องลม" [level=3]
    - paragraph: เป็นช่องแคบบริเวณขุนเขา ชวนตื่นตาด้วยแนวเขาสลับซ้อนเขียวขจีปกคลุมทุ่งหญ้า โดยเฉพาะในฤดูฝน กิจกรรมท่องเที่ยวเริ่มด้วยการนั่งเรือไปยังต้นน้ำ เ…
    - text: "ขอบเขต: ขอบเขตประเทศจาก Natural Earth 50m (public domain) เมืองนครนายก"
  - heading "แหล่งข้อมูลที่เชื่อมต่อ" [level=2]
  - link "Thailand Geography JSON":
    - /url: https://github.com/thailand-geography-data/thailand-geography-json
  - text: เชื่อมต่อแล้ว
  - paragraph: "Open-source dataset: 6 regions, 77 provinces, 928 districts with standard codes. Refreshed via npm run data:refresh."
  - paragraph: "สิทธิ์ใช้งาน: MIT · ความถี่การอัปเดต: irregular"
  - link "TAT Open Data Catalog — Tourist Attractions":
    - /url: https://datacatalog.tat.or.th
  - text: เชื่อมต่อแล้ว
  - paragraph: Verified live 2026-11-27 via CKAN package_show; 8,634 attraction records covering all 77 provinces. Fetched at dataset-build time and served from the committed snapshot.
  - paragraph: "สิทธิ์ใช้งาน: Open Data Common · ความถี่การอัปเดต: yearly"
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
> 21  |     await expect(page).toHaveURL(/\/explore/);
      |                        ^ Error: expect(page).toHaveURL(expected) failed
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
  39  |     await expect(page).toHaveURL(/search=/);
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
```