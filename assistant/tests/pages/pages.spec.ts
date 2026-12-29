import { expect, test, type Page } from '@playwright/test';

/**
 * The static site as GitHub Pages serves it: under a base path and with no
 * server. Addresses here are relative ("explore/") so the base path applies.
 */

const cards = (page: Page) => page.locator('main a[href*="/places/"]');

// Anything of ours that is missing (a forgotten base path, a leftover /api call) fails the test.
let missing: string[] = [];
test.beforeEach(({ page }) => {
  missing = [];
  page.on('response', (response) => {
    if (response.url().startsWith('http://localhost') && response.status() >= 400) missing.push(response.url());
  });
  page.on('pageerror', (error) => missing.push(String(error)));
});
test.afterEach(({}, info) => {
  if (!info.title.startsWith('unknown')) expect(missing).toEqual([]);
});

test('homepage shows the map, and its search box finds places', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('ได้ทริปทั่วไทย');
  await expect(page.locator('.leaflet-marker-icon').first()).toBeVisible();
  await page.getByLabel('ค้นหาสถานที่ จังหวัด หรือหมวดหมู่').fill('น้ำตก');
  await page.getByRole('main').getByRole('button', { name: 'ค้นหา' }).click();
  await expect(page).toHaveURL(/\/explore\/\?search=/);
  await expect(cards(page).first()).toContainText('น้ำตก');
});

test('explore filters, sorts and pages', async ({ page }) => {
  await page.goto('explore/');
  await expect(page.getByText(/Page 1 of \d+/)).toBeVisible();
  await page.getByLabel('Search places').fill('วัด');
  await page.getByRole('button', { name: 'Search' }).click();
  await expect(page).toHaveURL(/search=/);
  await expect(cards(page).first()).toContainText('วัด');
  await page.getByRole('link', { name: 'Next' }).click();
  await expect(page.getByText(/Page 2 of \d+/)).toBeVisible();
});

test('search and recommendations answer', async ({ page }) => {
  await page.goto('search/');
  await page.getByLabel('Search term').fill('waterfall');
  await page.getByRole('main').getByRole('button', { name: 'Search' }).click();
  await expect(page.getByText(/results for/)).toBeVisible();
  await page.goto('recommend/');
  await page.getByRole('link', { name: 'อีสาน', exact: true }).click();
  await expect(page.getByText(/เลือกมาให้ \d+ แห่ง/)).toBeVisible();
});

test('a trip is planned, edited and reopened from its link', async ({ page, context }) => {
  await page.goto('plan/');
  await page.getByLabel('ไปจังหวัดไหน').selectOption('chiang-mai');
  await page.getByLabel('งบรวมทุกคน (บาท)').fill('9000');
  await page.getByRole('button', { name: 'จัดทริปให้เลย' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('ทริปเชียงใหม่');
  await expect(page).toHaveTitle(/ทริปเชียงใหม่/);
  const budget = page.getByRole('region', { name: 'งบประมาณ' });
  await expect(budget).toContainText('บาท');
  await expect(page.getByText('ปรับแผนด้วย AI')).toHaveCount(0);

  const stops = page.locator('ol > li');
  const before = await stops.count();
  await page.getByRole('link', { name: /^เอา .* ออก$/ }).first().click();
  await expect(stops).toHaveCount(before - 1);
  const copy = await context.newPage();
  await copy.goto(page.url());
  await expect(copy.locator('ol > li')).toHaveCount(before - 1);
  expect(await copy.getByRole('region', { name: 'งบประมาณ' }).innerText()).toBe(await budget.innerText());
});

test('events and markets list today, and an event leads to a plan', async ({ page }) => {
  await page.goto('events/markets/?day=3');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('ตลาดที่เปิดวัน');
  await expect(page.getByRole('link', { name: 'เปิดแผนที่' }).first()).toBeVisible();
  await page.goto('events/');
  await page.getByRole('link', { name: 'จัดทริปไปงานนี้' }).first().click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('ทริป');
});

test('stays filter by province and price', async ({ page }) => {
  await page.goto('stays/');
  await page.getByLabel('จังหวัด').selectOption('krabi');
  await page.getByLabel('งบต่อห้องต่อคืน').selectOption('1000');
  await page.getByRole('main').getByRole('button', { name: 'ค้นหา', exact: true }).click();
  await expect(page.getByRole('heading', { name: /พบ .* แห่งในกระบี่/ })).toBeVisible();
});

test('stays near the visitor are found on the device', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 18.79, longitude: 98.98 });
  await page.goto('stays/');
  await page.getByRole('button', { name: 'หาที่พักใกล้ฉัน' }).click();
  await expect(page.getByRole('heading', { name: /ใกล้คุณ \d+ แห่ง/ })).toBeVisible();
});

test('map page finds markers by name', async ({ page }) => {
  await page.goto('map/');
  await page.getByLabel('Filter map markers').fill('น้ำตก');
  await expect(page.getByText(/\d+ places with coordinates/)).toBeVisible();
  await expect(page.locator('.siamatlas-marker').first()).toBeVisible();
});

test('regions lead to a province and on to a place', async ({ page }) => {
  await page.goto('regions/');
  await page.getByRole('link', { name: /อุทัยธานี/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('อุทัยธานี');
  await cards(page).first().click();
  await expect(page.getByText('แหล่งที่มาของข้อมูล')).toBeVisible();
  await page.reload();
  await expect(page.getByText('ข้อมูลใช้งานจริง')).toBeVisible();
});

test('unknown address shows the not-found page', async ({ page }) => {
  await page.goto('places/this-does-not-exist-xyz/');
  await expect(page.getByText('ไม่พบหน้านี้บนแผนที่')).toBeVisible();
});
