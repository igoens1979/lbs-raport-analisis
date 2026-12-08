-- LBS Raport Analisis — Supabase schema
-- Run this file in Supabase SQL Editor (Dashboard > SQL Editor > New query).
-- It is idempotent: safe to re-run.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- reports: metadata + cached KPI summary for each uploaded Excel file
-- ---------------------------------------------------------------------------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  category text not null check (category in ('SURAT_JALAN', 'OMZET', 'INVOICE', 'KEUANGAN')),
  title text not null,
  period_start date,
  period_end date,
  file_url text,
  file_name text,
  column_mapping jsonb not null default '{}'::jsonb,
  summary_metrics jsonb not null default '{}'::jsonb,
  row_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists reports_user_created_idx on public.reports (user_id, created_at desc);
create index if not exists reports_user_category_idx on public.reports (user_id, category);

-- ---------------------------------------------------------------------------
-- report_rows: one transaction / delivery / invoice / journal line
-- ---------------------------------------------------------------------------
create table if not exists public.report_rows (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  row_index integer not null,
  transaction_date date,
  normalized_data jsonb not null default '{}'::jsonb,
  raw_data jsonb not null default '{}'::jsonb,
  unique (report_id, row_index)
);

create index if not exists report_rows_report_idx on public.report_rows (report_id);
create index if not exists report_rows_report_date_idx on public.report_rows (report_id, transaction_date);

-- ---------------------------------------------------------------------------
-- Storage: private bucket, files organised as <user_id>/<report_id>/<file>
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'excel-reports',
  'excel-reports',
  false,
  20971520,
  array[
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel',
    'text/csv'
  ]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.reports enable row level security;
alter table public.report_rows enable row level security;

drop policy if exists "reports_select_own" on public.reports;
create policy "reports_select_own" on public.reports
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "reports_insert_own" on public.reports;
create policy "reports_insert_own" on public.reports
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "reports_update_own" on public.reports;
create policy "reports_update_own" on public.reports
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "reports_delete_own" on public.reports;
create policy "reports_delete_own" on public.reports
  for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "report_rows_select_own" on public.report_rows;
create policy "report_rows_select_own" on public.report_rows
  for select to authenticated using (
    exists (select 1 from public.reports r where r.id = report_id and r.user_id = auth.uid())
  );

drop policy if exists "report_rows_insert_own" on public.report_rows;
create policy "report_rows_insert_own" on public.report_rows
  for insert to authenticated with check (
    exists (select 1 from public.reports r where r.id = report_id and r.user_id = auth.uid())
  );

drop policy if exists "report_rows_update_own" on public.report_rows;
create policy "report_rows_update_own" on public.report_rows
  for update to authenticated using (
    exists (select 1 from public.reports r where r.id = report_id and r.user_id = auth.uid())
  ) with check (
    exists (select 1 from public.reports r where r.id = report_id and r.user_id = auth.uid())
  );

drop policy if exists "report_rows_delete_own" on public.report_rows;
create policy "report_rows_delete_own" on public.report_rows
  for delete to authenticated using (
    exists (select 1 from public.reports r where r.id = report_id and r.user_id = auth.uid())
  );

-- Storage policies: users may only touch objects inside their own folder.
drop policy if exists "excel_reports_select_own" on storage.objects;
create policy "excel_reports_select_own" on storage.objects
  for select to authenticated using (
    bucket_id = 'excel-reports' and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "excel_reports_insert_own" on storage.objects;
create policy "excel_reports_insert_own" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'excel-reports' and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "excel_reports_update_own" on storage.objects;
create policy "excel_reports_update_own" on storage.objects
  for update to authenticated using (
    bucket_id = 'excel-reports' and (storage.foldername(name))[1] = auth.uid()::text
  ) with check (
    bucket_id = 'excel-reports' and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "excel_reports_delete_own" on storage.objects;
create policy "excel_reports_delete_own" on storage.objects
  for delete to authenticated using (
    bucket_id = 'excel-reports' and (storage.foldername(name))[1] = auth.uid()::text
  );
