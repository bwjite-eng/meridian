-- Juan Etinger Advisory — Supabase schema
-- Run in Supabase SQL Editor. Uses Supabase Auth; do not place service_role keys in the browser.
create extension if not exists pgcrypto;

create table if not exists public.jea_clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  email text,
  investment_start date,
  initial_investment numeric(20,2) not null default 0 check (initial_investment >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.jea_clients add column if not exists initial_investment numeric(20,2) not null default 0;

create table if not exists public.jea_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id uuid not null references public.jea_clients(id) on delete cascade,
  report_date date not null,
  period_start date,
  period_end date,
  beginning_value numeric(20,2) not null check (beginning_value >= 0),
  contributions numeric(20,2) not null default 0 check (contributions >= 0),
  withdrawals numeric(20,2) not null default 0 check (withdrawals >= 0),
  ending_value numeric(20,2) not null check (ending_value >= 0),
  commentary text,
  "executiveSummary" text,
  "marketCommentary" text,
  "riskAssessment" text,
  "investmentOutlook" text,
  "advisorNotes" text,
  education text,
  market_data jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(client_id, report_date),
  check (period_start is null or period_end is null or period_start <= period_end)
);

create index if not exists jea_clients_user_id_idx on public.jea_clients(user_id);
create index if not exists jea_reports_user_date_idx on public.jea_reports(user_id, report_date desc);
create index if not exists jea_reports_client_date_idx on public.jea_reports(client_id, report_date desc);

alter table public.jea_clients enable row level security;
alter table public.jea_reports enable row level security;

drop policy if exists "advisor owns clients" on public.jea_clients;
create policy "advisor owns clients" on public.jea_clients
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "advisor owns reports" on public.jea_reports;
create policy "advisor owns reports" on public.jea_reports
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Prevent a report being attached to a client owned by another authenticated account.
create or replace function public.jea_check_report_owner()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (
    select 1 from public.jea_clients c
    where c.id = new.client_id and c.user_id = new.user_id
  ) then
    raise exception 'Report client does not belong to this advisor account';
  end if;
  return new;
end;
$$;

drop trigger if exists jea_report_owner_check on public.jea_reports;
create trigger jea_report_owner_check before insert or update on public.jea_reports
  for each row execute function public.jea_check_report_owner();

-- Keep update timestamps current.
create or replace function public.jea_set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;
drop trigger if exists jea_clients_updated_at on public.jea_clients;
create trigger jea_clients_updated_at before update on public.jea_clients
  for each row execute function public.jea_set_updated_at();
drop trigger if exists jea_reports_updated_at on public.jea_reports;
create trigger jea_reports_updated_at before update on public.jea_reports
  for each row execute function public.jea_set_updated_at();

-- NOTE: this is an advisor-only workspace. It does not implement a client-facing login portal.
