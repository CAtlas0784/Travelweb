/**
 * CLI sync runner — seeds the platform from verified open data sources
 * without going through the web app.
 *
 * Usage (from the `assistant` folder):
 *   node --env-file=.env.local --import tsx scripts/sync.ts thai-geography-dataset
 *   node --env-file=.env.local --import tsx scripts/sync.ts tat-open-catalog
 *
 * Requires SUPABASE_SERVICE_ROLE_KEY (writes RLS-protected tables).
 */

import { createServerClient } from '@supabase/ssr';
import { runSync, consoleLogger } from '../src/lib/data-sources/sync-runner';

const USAGE = 'Usage: node --import tsx scripts/sync.ts <thai-geography-dataset|tat-open-catalog>';

async function main(): Promise<void> {
  const source = process.argv[2];
  if (!source) {
    console.error(USAGE);
    process.exit(1);
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    console.error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Load .env.local via --env-file.',
    );
    process.exit(1);
  }

  const supabase = createServerClient(url, serviceKey, {
    cookies: {
      getAll: () => [],
      setAll: () => {
        // CLI never sets cookies.
      },
    },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  consoleLogger(source).info('Starting CLI sync');
  const result = await runSync(supabase, source, { jobType: 'full' });

  if (result.status === 'failed') {
    console.error('Sync failed:', result.error);
    process.exit(1);
  }
  console.log('Sync succeeded:', result.stats);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
