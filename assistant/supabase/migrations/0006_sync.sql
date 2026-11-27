-- ============================================================
-- SiamAtlas — 0006_sync.sql
-- Import pipeline bookkeeping: sync jobs + logs. Rows are written by the
-- server-side sync runner (service-role, privileged by necessity) and are
-- admin-readable; ordinary users have no access.
-- ============================================================

create table public.sync_jobs (
  id           uuid primary key default gen_random_uuid(),
  source_id    uuid not null references public.data_sources (id) on delete cascade,
  job_type     text not null check (job_type in ('full', 'incremental', 'test')),
  status       text not null default 'queued'
               check (status in ('queued', 'running', 'succeeded', 'failed', 'cancelled')),
  stats        jsonb not null default '{}',
  error        text,
  started_at   timestamptz,
  finished_at  timestamptz,
  triggered_by uuid references auth.users (id) on delete set null,
  created_at   timestamptz not null default now()
);

create index sync_jobs_source_idx on public.sync_jobs (source_id, created_at desc);

create table public.sync_logs (
  id         uuid primary key default gen_random_uuid(),
  job_id     uuid not null references public.sync_jobs (id) on delete cascade,
  level      text not null check (level in ('info', 'warn', 'error')),
  message    text not null,
  context    jsonb,
  created_at timestamptz not null default now()
);

create index sync_logs_job_idx on public.sync_logs (job_id, created_at);
