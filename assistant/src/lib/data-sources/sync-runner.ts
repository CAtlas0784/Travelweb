/**
 * Sync runner: fetches normalized batches from adapters and persists them
 * with provenance, duplicate detection, and full job bookkeeping.
 *
 * Privilege note (documented in docs/security.md): the runner writes geo
 * hierarchy, taxonomy, places, provenance, external_records, and sync_jobs
 * — tables that RLS reserves for admins or closes entirely from clients.
 * It therefore runs with the service-role client. This is a genuinely
 * privileged, server-only operation; no user-facing route ever touches it
 * except through the admin-only trigger.
 *
 * Conflict policy (direction brief §9): administrator-edited content
 * (content_source='admin') is NEVER overwritten by imported data — such
 * records are counted as conflicts and skipped.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import { DATA_SOURCE_REGISTRY } from './registry';
import { ThaiGeographyAdapter } from './providers/thai-geography';
import { TatCatalogAdapter } from './providers/tat-catalog';
import { slugifyLatin } from './normalizers/text';
import type { ImportAdapter, NormalizedBatch, SyncLogger } from './types';
import type { PlaceRow } from '@/types/database';

const BATCH_SIZE = 500;

export interface SyncResult {
  jobId: string;
  status: 'succeeded' | 'failed';
  stats: Record<string, number>;
  error?: string;
}

function resolveAdapter(slug: string): ImportAdapter | null {
  const adapters: ImportAdapter[] = [new ThaiGeographyAdapter(), new TatCatalogAdapter()];
  return adapters.find((a) => a.sourceSlug === slug) ?? null;
}

/** Upserts the registry into data_sources (idempotent). */
export async function ensureDataSources(supabase: SupabaseClient): Promise<void> {
  const { error } = await supabase.from('data_sources').upsert(DATA_SOURCE_REGISTRY, {
    onConflict: 'slug',
  });
  if (error) throw new Error(`data_sources upsert failed: ${error.message}`);
}

/** Minimal console logger used by the CLI script. */
export function consoleLogger(sourceSlug: string): SyncLogger {
  const prefix = `[sync:${sourceSlug}]`;
  return {
    info: (message, context) => console.log(prefix, message, context ?? ''),
    warn: (message, context) => console.warn(prefix, 'WARN', message, context ?? ''),
    error: (message, context) => console.error(prefix, 'ERROR', message, context ?? ''),
  };
}

interface BufferedLogger extends SyncLogger {
  entries: Array<{ level: 'info' | 'warn' | 'error'; message: string; context?: Record<string, unknown> }>;
}

function bufferedLogger(sourceSlug: string): BufferedLogger {
  const entries: BufferedLogger['entries'] = [];
  return {
    entries,
    info: (message, context) => {
      entries.push({ level: 'info', message: `${sourceSlug}: ${message}`, context });
    },
    warn: (message, context) => {
      entries.push({ level: 'warn', message: `${sourceSlug}: ${message}`, context });
    },
    error: (message, context) => {
      entries.push({ level: 'error', message: `${sourceSlug}: ${message}`, context });
    },
  };
}

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

async function flushLogs(supabase: SupabaseClient, jobId: string, logger: BufferedLogger): Promise<void> {
  if (logger.entries.length === 0) return;
  const rows = logger.entries.map((e) => ({ job_id: jobId, level: e.level, message: e.message, context: e.context ?? null }));
  logger.entries = [];
  await supabase.from('sync_logs').insert(rows);
}

export interface RunSyncOptions {
  jobType?: 'full' | 'incremental' | 'test';
  triggeredBy?: string | null;
}

export async function runSync(
  supabase: SupabaseClient,
  sourceSlug: string,
  options: RunSyncOptions = {},
): Promise<SyncResult> {
  const adapter = resolveAdapter(sourceSlug);
  if (!adapter) throw new Error(`Unknown data source: ${sourceSlug}`);

  await ensureDataSources(supabase);

  const logger = bufferedLogger(sourceSlug);
  logger.info('Job starting', { jobType: options.jobType ?? 'full', adapter: adapter.label });

  const { data: sourceRow, error: sourceError } = await supabase
    .from('data_sources')
    .select('id, slug, name, homepage_url, license, attribution, notes')
    .eq('slug', sourceSlug)
    .single();
  if (sourceError || !sourceRow) {
    throw new Error(`data_sources row for ${sourceSlug} missing: ${sourceError?.message}`);
  }

  const { data: job, error: jobError } = await supabase
    .from('sync_jobs')
    .insert({
      source_id: sourceRow.id,
      job_type: options.jobType ?? 'full',
      status: 'running',
      started_at: new Date().toISOString(),
      triggered_by: options.triggeredBy ?? null,
    })
    .select('id')
    .single();
  if (jobError || !job) throw new Error(`sync_jobs insert failed: ${jobError?.message}`);
  const jobId = job.id as string;

  const stats: Record<string, number> = {
    fetched: 0,
    imported: 0,
    updated: 0,
    duplicates: 0,
    conflicts: 0,
    failed: 0,
  };

  try {
    const batch = await adapter.fetchNormalized({ logger });
    await flushLogs(supabase, jobId, logger);

    if (batch.kind === 'geo') {
      await importGeoHierarchy(supabase, jobId, logger, batch);
      stats.fetched = batch.provinces.length + batch.districts.length + batch.subdistricts.length;
      stats.imported = stats.fetched;
    } else {
      await importPlaces(supabase, sourceRow.id, jobId, logger, batch, stats);
    }
    await flushLogs(supabase, jobId, logger);

    await supabase
      .from('sync_jobs')
      .update({ status: 'succeeded', stats, finished_at: new Date().toISOString() })
      .eq('id', jobId);

    logger.info('Job finished', stats);
    return { jobId, status: 'succeeded', stats };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logger.error('Job failed', { error: message });
    await flushLogs(supabase, jobId, logger);
    await supabase
      .from('sync_jobs')
      .update({ status: 'failed', stats, error: message, finished_at: new Date().toISOString() })
      .eq('id', jobId);
    return { jobId, status: 'failed', stats, error: message };
  }
}

// ---------------------------------------------------------------------------
// Geo hierarchy import
// ---------------------------------------------------------------------------

type GeoBatch = Extract<NormalizedBatch, { kind: 'geo' }>;

async function importGeoHierarchy(
  supabase: SupabaseClient,
  jobId: string,
  logger: BufferedLogger,
  batch: GeoBatch,
): Promise<void> {
  await supabase.from('regions').upsert(
    batch.regions.map((r) => ({ slug: r.slug, name_th: r.nameTh, name_en: r.nameEn })),
    { onConflict: 'slug' },
  );

  const { data: regionRows } = await supabase.from('regions').select('id, slug');
  const regionIdBySlug = new Map((regionRows ?? []).map((r: { id: number; slug: string }) => [r.slug, r.id]));

  for (const group of chunk(batch.provinces, BATCH_SIZE)) {
    const rows = group
      .map((p) => {
        const regionId = regionIdBySlug.get(p.regionSlug);
        if (!regionId) return null;
        return {
          id: p.code,
          region_id: regionId,
          slug: p.slug,
          name_th: p.nameTh,
          name_en: p.nameEn,
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);
    const { error } = await supabase.from('provinces').upsert(rows, { onConflict: 'id' });
    if (error) throw new Error(`provinces upsert failed: ${error.message}`);
  }

  for (const group of chunk(batch.districts, BATCH_SIZE)) {
    const rows = group.map((d) => ({
      id: String(d.code),
      province_id: d.provinceCode,
      slug: d.slug,
      name_th: d.nameTh,
      name_en: d.nameEn,
    }));
    const { error } = await supabase.from('districts').upsert(rows, { onConflict: 'id' });
    if (error) throw new Error(`districts upsert failed: ${error.message}`);
  }

  for (const group of chunk(batch.subdistricts, BATCH_SIZE)) {
    const rows = group.map((s) => ({
      id: String(s.code),
      district_id: String(s.districtCode),
      name_th: s.nameTh,
      name_en: s.nameEn,
      zip_code: s.zipCode,
    }));
    const { error } = await supabase.from('subdistricts').upsert(rows, { onConflict: 'id' });
    if (error) throw new Error(`subdistricts upsert failed: ${error.message}`);
  }

  logger.info('Geo hierarchy imported', {
    regions: batch.regions.length,
    provinces: batch.provinces.length,
    districts: batch.districts.length,
    subdistricts: batch.subdistricts.length,
  });
}

// ---------------------------------------------------------------------------
// Places import
// ---------------------------------------------------------------------------

type PlacesBatch = Extract<NormalizedBatch, { kind: 'places' }>;

interface GeoMaps {
  provinceIdByName: Map<string, number>;
  districtIdByProvinceName: Map<string, Map<string, string>>;
  subdistrictIdByName: Map<string, string>;
}

async function loadGeoMaps(supabase: SupabaseClient): Promise<GeoMaps> {
  const { data: provinces } = await supabase.from('provinces').select('id, name_th');
  const { data: districts } = await supabase.from('districts').select('id, province_id, name_th');
  const { data: subdistricts } = await supabase.from('subdistricts').select('id, name_th');

  const provinceIdByName = new Map<string, number>();
  for (const row of provinces ?? []) {
    provinceIdByName.set((row as { name_th: string }).name_th.replace(/\s+/g, ''), (row as { id: number }).id);
  }

  const districtIdByProvinceName = new Map<string, Map<string, string>>();
  for (const row of (districts ?? []) as Array<{ id: string; province_id: number; name_th: string }>) {
    const provinceKey = String(row.province_id);
    let byName = districtIdByProvinceName.get(provinceKey);
    if (!byName) {
      byName = new Map();
      districtIdByProvinceName.set(provinceKey, byName);
    }
    byName.set(row.name_th.replace(/\s+/g, ''), row.id);
  }

  const subdistrictIdByName = new Map<string, string>();
  for (const row of (subdistricts ?? []) as Array<{ id: string; name_th: string }>) {
    subdistrictIdByName.set(row.name_th.replace(/\s+/g, ''), row.id);
  }

  return { provinceIdByName, districtIdByProvinceName, subdistrictIdByName };
}

async function importPlaces(
  supabase: SupabaseClient,
  sourceId: string,
  jobId: string,
  logger: BufferedLogger,
  batch: PlacesBatch,
  stats: Record<string, number>,
): Promise<void> {
  stats.fetched = batch.places.length;

  // 1. Taxonomy
  for (const group of chunk(batch.categories, BATCH_SIZE)) {
    const { error } = await supabase.from('categories').upsert(
      group.map((c) => ({
        slug: c.slug,
        name_th: c.nameTh,
        name_en: c.nameEn,
        parent_id: null,
        sort_order: c.sortOrder,
      })),
      { onConflict: 'slug' },
    );
    if (error) throw new Error(`categories upsert failed: ${error.message}`);
  }
  const { data: categoryRows } = await supabase.from('categories').select('id, slug');
  const categoryIdBySlug = new Map(
    (categoryRows ?? []).map((c: { id: string; slug: string }) => [c.slug, c.id]),
  );
  // Link children to parents.
  for (const group of chunk(batch.categories.filter((c) => c.parentSlug), 500)) {
    for (const category of group) {
      const parentId = categoryIdBySlug.get(category.parentSlug!);
      const id = categoryIdBySlug.get(category.slug);
      if (parentId && id) {
        await supabase.from('categories').update({ parent_id: parentId }).eq('id', id);
      }
    }
  }
  logger.info('Categories ready', { count: batch.categories.length });

  // 2. Geo name maps
  const geoMaps = await loadGeoMaps(supabase);
  let geoMatchFailures = 0;

  // 3. Stage external records (idempotent on source_id + external_id).
  for (const group of chunk(batch.places, BATCH_SIZE)) {
    const rows = group.map((place) => ({
      source_id: sourceId,
      external_id: place.externalId,
      raw_payload: place.raw as object,
      status: 'pending',
    }));
    const { error } = await supabase
      .from('external_records')
      .upsert(rows, { onConflict: 'source_id,external_id' });
    if (error) throw new Error(`external_records upsert failed: ${error.message}`);
  }
  logger.info('External records staged', { count: batch.places.length });

  // 4. Provenance lookup: which external ids already produced a place?
  const { data: existingProvenance } = await supabase
    .from('place_source_records')
    .select('place_id, external_id')
    .eq('source_id', sourceId);
  const placeIdByExternalId = new Map(
    (existingProvenance ?? []).map((p: { place_id: string; external_id: string }) => [p.external_id, p.place_id]),
  );

  // 5. Existing place slugs for uniqueness management.
  const { data: existingPlaces } = await supabase.from('places').select('id, slug, name_th, province_id');
  const usedSlugs = new Set(
    (existingPlaces ?? []).map((p: { slug: string }) => p.slug),
  );
  const placesByNameProvince = new Map<string, PlaceRow>();
  for (const row of (existingPlaces ?? []) as PlaceRow[]) {
    const key = `${row.name_th}|${row.province_id ?? ''}`;
    if (!placesByNameProvince.has(key)) placesByNameProvince.set(key, row);
  }

  // 6. Main loop.
  let counter = 0;
  for (const place of batch.places) {
    counter += 1;
    if (counter % 500 === 0) {
      logger.info('Import progress', { processed: counter, ...stats });
      await flushLogs(supabase, jobId, logger);
    }

    const provinceId = place.provinceNameTh
      ? geoMaps.provinceIdByName.get(place.provinceNameTh.replace(/\s+/g, ''))
      : undefined;
    if (place.provinceNameTh && provinceId === undefined) geoMatchFailures += 1;

    const districtId = provinceId
      ? geoMaps.districtIdByProvinceName.get(String(provinceId))?.get(place.districtNameTh?.replace(/\s+/g, '') ?? '')
      : undefined;
    const subdistrictId = place.subdistrictNameTh
      ? geoMaps.subdistrictIdByName.get(place.subdistrictNameTh.replace(/\s+/g, ''))
      : undefined;

    try {
      const existingPlaceId = placeIdByExternalId.get(place.externalId);
      if (existingPlaceId) {
        const { data: existingPlace } = await supabase
          .from('places')
          .select('id, content_source')
          .eq('id', existingPlaceId)
          .single();
        if (existingPlace?.content_source === 'admin') {
          stats.conflicts += 1;
          continue;
        }
        await supabase
          .from('places')
          .update({
            name_th: place.nameTh,
            name_en: place.nameEn,
            description_th: place.descriptionTh,
            description_en: place.descriptionEn,
            lat: place.lat,
            lng: place.lng,
            address_th: place.addressTh,
            website_url: place.websiteUrl,
            phone: place.phone,
            opening_hours: place.openingHoursRaw ? { raw: place.openingHoursRaw } : null,
            admission: place.admissionRaw,
            province_id: provinceId ?? null,
            district_id: districtId ?? null,
            subdistrict_id: subdistrictId ?? null,
            content_source: 'imported',
            updated_at: new Date().toISOString(),
          })
          .eq('id', existingPlaceId);
        await attachCategories(supabase, existingPlaceId, place.categorySlugs, categoryIdBySlug);
        stats.updated += 1;
        continue;
      }

      const duplicateKey = `${place.nameTh}|${provinceId ?? ''}`;
      const duplicate = placesByNameProvince.get(duplicateKey);
      if (duplicate) {
        // Another provider (or admin) already describes this destination:
        // link provenance instead of creating a near-duplicate row.
        await supabase.from('place_source_records').upsert(
          {
            place_id: duplicate.id,
            source_id: sourceId,
            external_id: place.externalId,
            original_url: place.originalUrl,
            license: 'Open Data Common',
            retrieved_at: new Date().toISOString(),
            verified_at: new Date().toISOString(),
          },
          { onConflict: 'place_id,source_id,external_id' },
        );
        await supabase
          .from('external_records')
          .update({ status: 'duplicate', place_id: duplicate.id, verified_at: new Date().toISOString() })
          .eq('source_id', sourceId)
          .eq('external_id', place.externalId);
        await attachCategories(supabase, duplicate.id, place.categorySlugs, categoryIdBySlug);
        stats.duplicates += 1;
        continue;
      }

      const slug = await generateUniqueSlug(supabase, place, usedSlugs);
      const { data: inserted, error: insertError } = await supabase
        .from('places')
        .insert({
          slug,
          name_th: place.nameTh,
          name_en: place.nameEn,
          description_th: place.descriptionTh,
          description_en: place.descriptionEn,
          lat: place.lat,
          lng: place.lng,
          address_th: place.addressTh,
          website_url: place.websiteUrl,
          phone: place.phone,
          opening_hours: place.openingHoursRaw ? { raw: place.openingHoursRaw } : null,
          admission: place.admissionRaw,
          province_id: provinceId ?? null,
          district_id: districtId ?? null,
          subdistrict_id: subdistrictId ?? null,
          status: 'published',
          content_source: 'imported',
        })
        .select('id')
        .single();
      if (insertError || !inserted) throw new Error(`place insert failed: ${insertError?.message}`);
      const placeId = inserted.id as string;
      usedSlugs.add(slug);
      placesByNameProvince.set(duplicateKey, {
        id: placeId,
        slug,
        name_th: place.nameTh,
        province_id: provinceId ?? null,
      } as PlaceRow);

      await supabase.from('place_source_records').upsert(
        {
          place_id: placeId,
          source_id: sourceId,
          external_id: place.externalId,
          original_url: place.originalUrl,
          license: 'Open Data Common',
          retrieved_at: new Date().toISOString(),
          verified_at: new Date().toISOString(),
        },
        { onConflict: 'place_id,source_id,external_id' },
      );
      await supabase
        .from('external_records')
        .update({ status: 'imported', place_id: placeId, verified_at: new Date().toISOString() })
        .eq('source_id', sourceId)
        .eq('external_id', place.externalId);
      await attachCategories(supabase, placeId, place.categorySlugs, categoryIdBySlug);
      stats.imported += 1;
    } catch (error) {
      stats.failed += 1;
      if (stats.failed <= 5) {
        logger.warn('Record import failed', {
          externalId: place.externalId,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }
  }

  if (geoMatchFailures > 0) {
    logger.warn('Province name matching gaps', { unmatched: geoMatchFailures });
  }
  logger.info('Places import finished', stats);
}

async function attachCategories(
  supabase: SupabaseClient,
  placeId: string,
  categorySlugs: string[],
  categoryIdBySlug: Map<string, string>,
): Promise<void> {
  const rows = categorySlugs
    .map((slug, index) => {
      const categoryId = categoryIdBySlug.get(slug);
      if (!categoryId) return null;
      return { place_id: placeId, category_id: categoryId, is_primary: index === 0 };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null);
  if (rows.length === 0) return;
  const { error } = await supabase
    .from('place_categories')
    .upsert(rows, { onConflict: 'place_id,category_id' });
  if (error) {
    // Non-fatal: category joins are recoverable on the next sync.
    console.error('[sync] place_categories upsert failed', error.message);
  }
}

/** Deterministic slug from English name, falling back to `tat-<id>`. */
async function generateUniqueSlug(
  supabase: SupabaseClient,
  place: { nameEn: string | null; externalId: string },
  usedSlugs: Set<string>,
): Promise<string> {
  const base = slugifyLatin(place.nameEn) ?? `tat-${place.externalId}`;
  let candidate = base;
  let counter = 2;
  while (usedSlugs.has(candidate) || (await slugExists(supabase, candidate))) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }
  return candidate;
}

async function slugExists(supabase: SupabaseClient, slug: string): Promise<boolean> {
  const { data } = await supabase.from('places').select('id').eq('slug', slug).maybeSingle();
  return Boolean(data);
}
