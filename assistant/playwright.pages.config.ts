import { defineConfig, devices } from '@playwright/test';

/** Tests of the GitHub Pages build: run `npm run build:pages` first. */
const base = (process.env.PAGES_BASE_PATH ?? '/Travelweb').replace(/\/$/, '');

export default defineConfig({
  testDir: './tests/pages',
  fullyParallel: true,
  forbidOnly: true,
  expect: { timeout: 15_000 },
  reporter: [['list']],
  use: { baseURL: `http://localhost:4000${base}/`, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'npm run start:pages',
    url: `http://localhost:4000${base}/`,
    reuseExistingServer: !process.env.CI,
  },
});
