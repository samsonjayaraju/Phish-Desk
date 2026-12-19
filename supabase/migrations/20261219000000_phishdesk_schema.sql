-- PhishDesk schema: reports are grouped by normalized link (or message hash when there's no link).
-- The verdict lives on the group, so one reviewer decision resolves every report in it.

create extension if not exists pgcrypto;

create table if not exists public.groups (
  id              uuid primary key default gen_random_uuid(),
  group_key       text not null unique,          -- normalized URL, or 'msg:<hash>'
  url             text,
  domain          text,
  category        text not null default 'other',
  report_count    int  not null default 0,
  max_risk        int  not null default 0,
  status          text not null default 'submitted' check (status in ('submitted','under_review','resolved')),
  verdict         text check (verdict in ('safe','suspicious','scam')),
  reviewer_note   text,
  reviewed_by     text,
  reviewed_at     timestamptz,
  first_viewed_at timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table if not exists public.reports (
  id             uuid primary key default gen_random_uuid(),
  tracking_code  text not null unique,
  group_id       uuid not null references public.groups(id) on delete cascade,
  message_text   text not null,
  raw_url        text,
  category       text not null default 'other',
  risk_score     int  not null default 0,
  flags          jsonb not null default '[]'::jsonb,
  screenshot_url text,
  created_at     timestamptz not null default now()
);

create index if not exists reports_group_id_idx on public.reports(group_id);
create index if not exists groups_queue_idx on public.groups(status, report_count desc, max_risk desc);
create index if not exists groups_verdict_idx on public.groups(verdict);

-- Only the Hono API (direct Postgres connection) touches these tables.
-- RLS on with no policies = the public Data API (anon / publishable key) can't read or write them.
alter table public.groups  enable row level security;
alter table public.reports enable row level security;
