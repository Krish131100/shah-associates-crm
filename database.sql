-- ============================================================
-- Shah & Associates — Practice Management App
-- Database Setup SQL
-- Run in: Supabase Dashboard > SQL Editor > New Query
-- ============================================================


-- ─────────────────────────────────────────────────────────────
-- HELPER: auto-update updated_at timestamp on any row change
-- ─────────────────────────────────────────────────────────────
create or replace function handle_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;


-- ─────────────────────────────────────────────────────────────
-- 1. PROFILES
--    One row per team member, auto-created from auth.users.
--    Roles:
--      'admin'     — full access, can invite & deactivate members
--      'sub_admin' — full data access, cannot manage team
--
--    Admin users are created directly in Supabase Auth dashboard,
--    then their profile role is updated to 'admin' in Table Editor.
--    Sub-admins are invited via the Team page (Edge Function).
-- ─────────────────────────────────────────────────────────────
create table if not exists profiles (
  id          uuid        primary key references auth.users(id) on delete cascade,
  email       text        not null,
  full_name   text        not null,
  role        text        not null default 'sub_admin'
                          check (role in ('admin', 'sub_admin')),
  is_active   boolean     not null default true,
  created_at  timestamptz not null default now()
);

-- Auto-create a profile row whenever a new user is added in Supabase Auth.
-- When inviting via Edge Function, full_name and role='sub_admin' are passed
-- in raw_user_meta_data so the trigger picks them up automatically.
create or replace function handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'role', 'sub_admin')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();


-- ─────────────────────────────────────────────────────────────
-- 2. CLIENTS
--    Core client record. Status = is_active (active / inactive).
--    account_manager_id must reference a profile (team member).
-- ─────────────────────────────────────────────────────────────
create table if not exists clients (
  id                 uuid        primary key default gen_random_uuid(),
  business_name      text        not null,
  client_code        text        not null unique,
  contact_person     text        not null,
  account_manager_id uuid        not null references profiles(id),
  is_active          boolean     not null default true,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

drop trigger if exists clients_updated_at on clients;
create trigger clients_updated_at
  before update on clients
  for each row execute function handle_updated_at();


-- ─────────────────────────────────────────────────────────────
-- 3. SERVICES
--    The catalog of services offered by the firm.
-- ─────────────────────────────────────────────────────────────
create table if not exists services (
  id           uuid        primary key default gen_random_uuid(),
  name         text        not null,
  description  text,
  frequency    text        not null
                           check (frequency in ('monthly', 'yearly', 'one_time')),
  default_fee  numeric(12, 2) not null default 0,
  is_active    boolean     not null default true,
  created_at   timestamptz not null default now()
);


-- ─────────────────────────────────────────────────────────────
-- 4. CLIENT_SERVICES
--    Which services are assigned to which clients.
--    custom_fee overrides the service default_fee when set.
-- ─────────────────────────────────────────────────────────────
create table if not exists client_services (
  id          uuid        primary key default gen_random_uuid(),
  client_id   uuid        not null references clients(id)  on delete cascade,
  service_id  uuid        not null references services(id) on delete cascade,
  custom_fee  numeric(12, 2),
  is_active   boolean     not null default true,
  assigned_at timestamptz not null default now(),
  unique (client_id, service_id)
);


-- ─────────────────────────────────────────────────────────────
-- 5. TIME_ENTRIES
--    Manual time logs: who logged, for which client/service.
-- ─────────────────────────────────────────────────────────────
create table if not exists time_entries (
  id          uuid        primary key default gen_random_uuid(),
  client_id   uuid        not null references clients(id)  on delete cascade,
  service_id  uuid        not null references services(id) on delete cascade,
  user_id     uuid        not null references profiles(id),
  date        date        not null,
  minutes     integer     not null check (minutes > 0),
  notes       text,
  created_at  timestamptz not null default now()
);


-- ─────────────────────────────────────────────────────────────
-- 6. FEE_RECORDS
--    Created on demand (never pre-generated) when a cell is
--    clicked in the Fees Tracker grid.
--    period_month = NULL means the service is yearly (one cell
--    per year). Values 1–12 are used for monthly services.
-- ─────────────────────────────────────────────────────────────
create table if not exists fee_records (
  id            uuid        primary key default gen_random_uuid(),
  client_id     uuid        not null references clients(id)  on delete cascade,
  service_id    uuid        not null references services(id) on delete cascade,
  period_year   integer     not null,
  period_month  integer     check (period_month between 1 and 12),
  amount        numeric(12, 2),
  is_paid       boolean     not null default false,
  paid_date     date,
  notes         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Partial unique indexes handle the NULL period_month case correctly.
-- PostgreSQL UNIQUE constraints treat two NULLs as distinct, so we
-- use separate indexes: one for monthly rows, one for yearly rows.
create unique index if not exists fee_records_monthly_uk
  on fee_records (client_id, service_id, period_year, period_month)
  where period_month is not null;

create unique index if not exists fee_records_yearly_uk
  on fee_records (client_id, service_id, period_year)
  where period_month is null;

drop trigger if exists fee_records_updated_at on fee_records;
create trigger fee_records_updated_at
  before update on fee_records
  for each row execute function handle_updated_at();


-- ─────────────────────────────────────────────────────────────
-- 7. TASK_RECORDS
--    Created on demand when a cell is clicked in the Task
--    Tracker grid. Same period_month convention as fee_records.
-- ─────────────────────────────────────────────────────────────
create table if not exists task_records (
  id            uuid        primary key default gen_random_uuid(),
  client_id     uuid        not null references clients(id)  on delete cascade,
  service_id    uuid        not null references services(id) on delete cascade,
  period_year   integer     not null,
  period_month  integer     check (period_month between 1 and 12),
  is_done       boolean     not null default false,
  completed_by  uuid        references profiles(id),
  completed_at  timestamptz,
  notes         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create unique index if not exists task_records_monthly_uk
  on task_records (client_id, service_id, period_year, period_month)
  where period_month is not null;

create unique index if not exists task_records_yearly_uk
  on task_records (client_id, service_id, period_year)
  where period_month is null;

drop trigger if exists task_records_updated_at on task_records;
create trigger task_records_updated_at
  before update on task_records
  for each row execute function handle_updated_at();


-- ─────────────────────────────────────────────────────────────
-- 8. ROW LEVEL SECURITY (RLS)
--    Internal tool with max 3 users — all authenticated users
--    get full read/write access to all tables.
-- ─────────────────────────────────────────────────────────────
alter table profiles        enable row level security;
alter table clients         enable row level security;
alter table services        enable row level security;
alter table client_services enable row level security;
alter table time_entries    enable row level security;
alter table fee_records     enable row level security;
alter table task_records    enable row level security;

-- Drop existing policies first (safe to re-run)
drop policy if exists "authenticated_all" on profiles;
drop policy if exists "authenticated_all" on clients;
drop policy if exists "authenticated_all" on services;
drop policy if exists "authenticated_all" on client_services;
drop policy if exists "authenticated_all" on time_entries;
drop policy if exists "authenticated_all" on fee_records;
drop policy if exists "authenticated_all" on task_records;

create policy "authenticated_all" on profiles
  for all to authenticated using (true) with check (true);

create policy "authenticated_all" on clients
  for all to authenticated using (true) with check (true);

create policy "authenticated_all" on services
  for all to authenticated using (true) with check (true);

create policy "authenticated_all" on client_services
  for all to authenticated using (true) with check (true);

create policy "authenticated_all" on time_entries
  for all to authenticated using (true) with check (true);

create policy "authenticated_all" on fee_records
  for all to authenticated using (true) with check (true);

create policy "authenticated_all" on task_records
  for all to authenticated using (true) with check (true);


-- ─────────────────────────────────────────────────────────────
-- DONE
-- Verify tables were created:
--   select table_name from information_schema.tables
--   where table_schema = 'public' order by table_name;
-- ─────────────────────────────────────────────────────────────
