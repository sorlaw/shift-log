-- SCHEMA: SHIFT LOG SYSTEM
-- This file contains the complete database schema including Tables, Functions, and RLS Policies.

-- ==========================================
-- 1. FUNCTIONS & HELPERS
-- ==========================================

-- Helper to safely get the current user's organization ID
-- Bypasses RLS to avoid infinite recursion when querying profiles table.
create or replace function public.get_auth_user_organization_id()
returns uuid
language sql
security definer
set search_path = public
stable
as $$
  select organization_id
  from public.profiles
  where id = auth.uid()
  limit 1;
$$;


-- ==========================================
-- 2. TABLES
-- ==========================================

-- Organizations Table
create table if not exists public.organizations (
  id uuid not null default gen_random_uuid (),
  slug text not null unique,        -- e.g. 'warung-babe'
  name text not null,               -- e.g. 'Warung Babe Sejahtera'
  created_at timestamp with time zone not null default now(),
  constraint organizations_pkey primary key (id)
);

-- Profiles Table (Users)
create table if not exists public.profiles (
  id uuid not null references auth.users (id) on delete cascade,
  organization_id uuid references public.organizations(id),
  username text not null,           -- e.g. 'budi'
  full_name text null,
  role text default 'employee',     -- 'owner' or 'employee'
  updated_at timestamp with time zone,
  constraint profiles_pkey primary key (id)
);

-- Shift Logs Table
create table if not exists public.shift_logs (
  id uuid not null default gen_random_uuid (),
  organization_id uuid not null references public.organizations(id),
  user_id uuid not null references auth.users (id) on delete cascade,
  cash_amount numeric not null,
  cash_photo_url text null,
  notes text null,
  created_at timestamp with time zone not null default now(),
  constraint shift_logs_pkey primary key (id)
);


-- ==========================================
-- 3. ROW LEVEL SECURITY (RLS)
-- ==========================================

-- Enable RLS on all tables
alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.shift_logs enable row level security;

-- ------------------------------
-- Policies: Organizations
-- ------------------------------

-- Allow all authenticated users to read organizations (needed for validation)
create policy "Authenticated users can read organizations" on public.organizations
  for select
  to authenticated
  using (true);

-- Allow authenticated users (new owners) to create an organization
create policy "Authenticated users can insert organizations" on public.organizations
  for insert
  to authenticated
  with check (true);


-- ------------------------------
-- Policies: Profiles
-- ------------------------------

-- View: Users can view profiles within their own organization (or their own profile)
create policy "Users can view profiles of their organization" on public.profiles
  for select
  to authenticated
  using (
      organization_id = get_auth_user_organization_id()
      OR
      id = auth.uid()
  );

-- Insert: Authenticated users can create a profile (during signup)
create policy "Authenticated users can insert profiles" on public.profiles
  for insert
  to authenticated
  with check (true);

-- Update: Users can update their own profile
create policy "Users can update their own profile" on public.profiles
  for update
  to authenticated
  using (auth.uid() = id);


-- ------------------------------
-- Policies: Shift Logs
-- ------------------------------

-- View: Users can only view logs from their organization
create policy "Users can view shift logs of their organization" on public.shift_logs
  for select
  to authenticated
  using (
    organization_id = get_auth_user_organization_id()
  );

-- Insert: Users can insert logs ONLY for their organization
create policy "Users can insert shift logs for their organization" on public.shift_logs
  for insert
  to authenticated
  with check (
    organization_id = get_auth_user_organization_id()
    and
    auth.uid() = user_id
  );


-- ==========================================
-- 4. OPTIONAL SEEDS (TEST DATA)
-- ==========================================
-- Uncomment the following lines to seed data for testing
-- Note: This requires at least one user to exist in auth.users

/*
with new_org as (
  insert into public.organizations (name, slug)
  values ('Bisnis Maju Jaya', 'bisnis-maju')
  returning id
)
insert into public.profiles (id, organization_id, username, full_name, role)
select 
  (select id from auth.users order by created_at desc limit 1), -- Picks the latest user
  id, 
  'admin', 
  'Super Admin', 
  'owner'
from new_org;
*/
