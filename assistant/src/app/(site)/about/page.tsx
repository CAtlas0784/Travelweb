import type { Metadata } from 'next';
import Link from 'next/link';
import { getSnapshotMeta, getAllSources } from '@/lib/data-sources/store';
import { Card, Badge, Separator } from '@/components/ui/primitives';

export const metadata: Metadata = {
  title: 'About & data sources',
  description:
    'How SiamAtlas works, where the data comes from, licensing and attribution, and current limitations.',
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
      <h1 className="text-3xl font-bold tracking-tight">About SiamAtlas</h1>
      <p className="mt-4 text-base leading-relaxed text-fg-muted">
        SiamAtlas is a nationwide discovery website for places across Thailand — attractions,
        natural sites, cultural locations, and activities. It aggregates information from
        independent, verified open-data sources and presents it through one normalized interface,
        with the origin, license, and limitations of every record preserved.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <h2 className="font-semibold">No database</h2>
          <p className="mt-2 text-sm leading-relaxed text-fg-muted">
            Content comes from a build-time snapshot of the connected providers, refreshed with{' '}
            <code className="font-mono text-xs">npm run data:refresh</code>. No SQL, no persistence
            layer, no server state.
          </p>
        </Card>
        <Card className="p-5">
          <h2 className="font-semibold">No accounts</h2>
          <p className="mt-2 text-sm leading-relaxed text-fg-muted">
            Everything on the site is public and requires no registration. Personal features
            (favorites, collections) are documented as future work, not shipped half-broken.
          </p>
        </Card>
        <Card className="p-5">
          <h2 className="font-semibold">No AI</h2>
          <p className="mt-2 text-sm leading-relaxed text-fg-muted">
            Descriptions come from the sources themselves. The site generates no text — so it also
            invents none.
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
