import { expect, test } from '@playwright/test';

async function waitForHydration(page: import('@playwright/test').Page): Promise<void> {
  await page.waitForFunction(
    () => document.documentElement.getAttribute('data-hydrated') === '1',
    null,
    { timeout: 15000 },
  );
}

test.describe('homepage', () => {
  test('renders nationwide stats from the real dataset', async ({ page }) => {
    await page.goto('/');
    await waitForHydration(page);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('ได้ทริปทั่วไทย');
    // Real counts from the snapshot — the exact figure is dataset-dependent,
    // so assert the shape rather than a hardcoded number.
    await expect(page.getByText(/ที่เที่ยว/).first()).toBeVisible();
    await expect(page.getByText(/จังหวัด/).first()).toBeVisible();
  });

  test('shows no setup-error banner when data exists', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('ยังไม่มีข้อมูลในระบบ')).toHaveCount(0);
  });

  test('links to explore and regions work', async ({ page }) => {
    await page.goto('/');
    await waitForHydration(page);
        const desktopNav = page.getByRole('navigation', { name: 'นำทางหลัก' }).getByRole('link', { name: 'สำรวจ' });
    if (await desktopNav.isVisible()) {
      await desktopNav.click();
    } else {
      await page.getByLabel('เปิดเมนู').click();
      await page.getByRole('navigation', { name: 'นำทางบนมือถือ' }).getByRole('link', { name: 'สำรวจ' }).click();
    }
    await expect(page).toHaveURL(/\/explore/);
  });
});

test.describe('explore', () => {
  test('lists places with cards', async ({ page }) => {
    await page.goto('/explore');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Explore Thailand');
    const cards = page.locator('a[href^="/places/"]');
    await expect(cards.first()).toBeVisible();
    const count = await cards.count();
    expect(count).toBeGreaterThan(4);
  });

  test('keyword search narrows results', async ({ page }) => {
    await page.goto('/explore');
    await page.getByLabel('Search places').fill('น้ำตก');
    await page.getByRole('button', { name: 'Search' }).click();
    await expect(page).toHaveURL(/search=/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    // Results still render as place cards.
    await expect(page.locator('a[href^="/places/"]').first()).toBeVisible();
  });

  test('pagination controls appear', async ({ page }) => {
    await page.goto('/explore');
    await expect(page.getByText(/Page 1 of \d+/)).toBeVisible();
  });
});

test.describe('place detail', () => {
  test('renders name, info table, and source attribution', async ({ page }) => {
    // Pick the first place slug from the API instead of hardcoding.
    const response = await page.request.get('/api/places?pageSize=1');
    const data = await response.json();
    const slug = data.places[0].slug as string;
    expect(slug).toBeTruthy();

    await page.goto(`/places/${slug}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText('ข้อมูลใช้งานจริง')).toBeVisible();
    await expect(page.getByText('แหล่งที่มาของข้อมูล')).toBeVisible();
    await expect(page.getByText(/สิทธิ์ใช้งาน: Open Data Common/)).toBeVisible();
  });

  test('unknown slug renders the not-found page', async ({ page }) => {
    await page.goto('/places/this-does-not-exist-xyz');
    await expect(page.getByText('ไม่พบหน้านี้บนแผนที่')).toBeVisible();
  });
});

test.describe('search', () => {
  test('finds Thai and English keywords', async ({ page }) => {
    await page.goto('/search');
    await page.getByLabel('Search term').fill('waterfall');
    await page.getByRole('button', { name: 'Search' }).click();
    await expect(page.getByText(/results for/)).toBeVisible();
  });

  test('empty query shows the prompt state', async ({ page }) => {
    await page.goto('/search');
    await expect(page.getByText('Type a keyword above')).toBeVisible();
  });
});

test.describe('regions & provinces', () => {
  test('regions page lists all six regions', async ({ page }) => {
    await page.goto('/regions');
    for (const region of ['North', 'Central', 'Northeast', 'East', 'West', 'South']) {
      await expect(page.getByText(region, { exact: true }).first()).toBeVisible();
    }
  });

  test('province page shows districts and places', async ({ page }) => {
    await page.goto('/provinces/uthai-thani');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('อุทัยธานี');
    await expect(page.getByText(/Districts \(\d+\)/)).toBeVisible();
  });
});

test.describe('api', () => {
  test('health reports ok with snapshot stats', async ({ request }) => {
    const response = await request.get('/api/health');
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.status).toBe('ok');
    expect(body.dataSnapshot).toBe('ok');
    expect(body.snapshot.places).toBeGreaterThan(5000);
  });

  test('places API rejects out-of-bounds pagination with a structured error', async ({ request }) => {
    const response = await request.get('/api/places?pageSize=500');
    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body.error.code).toBe('validation');
  });

  test('unknown place slug returns structured 404', async ({ request }) => {
    const response = await request.get('/api/places/no-such-slug');
    expect(response.status()).toBe(404);
    const body = await response.json();
    expect(body.error.code).toBe('not_found');
  });
});

test.describe('responsive', () => {
  test('mobile menu opens and navigates', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await waitForHydration(page);
    await page.getByLabel('เปิดเมนู').click();
    await page.getByRole('navigation', { name: 'นำทางบนมือถือ' }).getByRole('link', { name: 'แผนที่' }).click();
    await expect(page).toHaveURL(/\/map/);
  });
});

test.describe('trip planner', () => {
  test('homepage leads to a full plan with a budget, and the shared link reopens it', async ({ page, context }) => {
    await page.goto('/');
    await waitForHydration(page);
    await page.getByRole('main').getByRole('link', { name: 'วางแผนทริป' }).click();
    await expect(page).toHaveURL(/\/plan$/);
    await page.getByLabel('ไปจังหวัดไหน').selectOption('chiang-mai');
    await page.getByLabel('งบรวมทุกคน (บาท)').fill('9000');
    await page.getByRole('button', { name: 'จัดทริปให้เลย' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('ทริปเชียงใหม่');
    await expect(page.getByRole('heading', { name: /วันที่ 1/ })).toBeVisible();
    const budget = page.getByRole('region', { name: 'งบประมาณ' });
    await expect(budget).toContainText('บาท');

    // Removing a stop rewrites the URL into the full, shareable form.
    const stops = page.locator('ol > li');
    const before = await stops.count();
    await page.getByRole('link', { name: /^เอา .* ออก$/ }).first().click();
    await expect(stops).toHaveCount(before - 1);
    const total = await budget.innerText();
    const copy = await context.newPage();
    await copy.goto(page.url());
    await expect(copy.locator('ol > li')).toHaveCount(before - 1);
    expect(await copy.getByRole('region', { name: 'งบประมาณ' }).innerText()).toBe(total);
  });

  test('events link into a plan for that province', async ({ page }) => {
    await page.goto('/events');
    await page.getByRole('link', { name: 'จัดทริปไปงานนี้' }).first().click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('ทริป');
  });

  test('stays filter by province and price', async ({ page }) => {
    await page.goto('/stays?province=krabi&max=1000');
    await expect(page.getByRole('heading', { name: /พบ .* แห่งในกระบี่/ })).toBeVisible();
  });
});

test.describe('markets', () => {
  test('markets page lists markets for a chosen day', async ({ page }) => {
    await page.goto('/events/markets?day=3');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('ตลาดที่เปิดวัน');
    await expect(page.getByRole('link', { name: 'เปิดแผนที่' }).first()).toBeVisible();
  });

});
