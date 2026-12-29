/**
 * `npm run build:pages` — builds the static site for GitHub Pages into out/.
 * PAGES_BASE_PATH ("/Travelweb") and PAGES_URL come from the deploy workflow;
 * without them the site is built for http://localhost:4000/Travelweb.
 */

import { spawnSync } from 'node:child_process';

const base = process.env.PAGES_BASE_PATH ?? '/Travelweb';
const url = process.env.PAGES_URL || `http://localhost:4000${base}`;
const { status } = spawnSync('npx next build', {
  stdio: 'inherit',
  shell: true, // npx is a .cmd file on Windows
  env: {
    ...process.env,
    NEXT_PUBLIC_STATIC_SITE: '1',
    NEXT_PUBLIC_BASE_PATH: base.replace(/\/$/, ''),
    NEXT_PUBLIC_SITE_URL: url.replace(/\/$/, ''),
  },
});
process.exit(status ?? 1);
