-- Vardren suite core: a shared employee record and a generic, tenant-isolated record store used by HR, Workforce,
-- Compliance, Recruitment, Payroll, Clients, Assets, Patrols and the other applications. There is ONE employee table.

alter table public.tenant_entitlements add column if not exists apps text[];  -- null = every application the plan includes

create table public.employees (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid references public.app_users(id) on delete set null,
  employee_number text not null,
  first_name text not null check (length(trim(first_name)) between 1 and 80),
  last_name text not null check (length(trim(last_name)) between 1 and 80),
  preferred_name text,
  email text check (email is null or length(email) <= 254),
  phone text check (phone is null or length(phone) <= 40),
  job_title text check (job_title is null or length(job_title) <= 120),
  department text check (department is null or length(department) <= 120),
  employment_type text not null default 'permanent' check (employment_type in ('permanent','fixed-term','zero-hours','part-time','contractor','agency')),
  contracted_hours numeric(5,2) check (contracted_hours is null or (contracted_hours >= 0 and contracted_hours <= 168)),
  line_manager_id uuid,
  site_ids uuid[] not null default '{}',
  start_date date,
  end_date date,
  status text not null default 'onboarding' check (status in ('applicant','onboarding','active','suspended','leaver')),
  activated_at timestamptz,
  created_by uuid references public.app_users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  unique (organization_id, employee_number),
  foreign key (organization_id, line_manager_id) references public.employees(organization_id, id) on delete set null (line_manager_id)
);
create index employees_org_status_idx on public.employees(organization_id, status);
create unique index employees_org_user_idx on public.employees(organization_id, user_id) where user_id is not null;

-- Pay, tax, bank and health-related fields live apart so they can be gated by their own permission and never travel with the directory.
create table public.employee_private (
  organization_id uuid not null,
  employee_id uuid not null,
  data jsonb not null default '{}'::jsonb check (octet_length(data::text) < 20000),
  updated_by uuid references public.app_users(id),
  updated_at timestamptz not null default now(),
  primary key (organization_id, employee_id),
  foreign key (organization_id, employee_id) references public.employees(organization_id, id) on delete cascade
);

create table public.suite_counters (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  collection text not null,
  last_value bigint not null default 0,
  primary key (organization_id, collection)
);

create table public.suite_records (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  collection text not null check (collection ~ '^[a-z][a-z0-9.-]{1,60}$'),
  reference text not null,
  status text not null default 'open' check (length(status) between 1 and 40),
  sensitivity text not null default 'standard' check (sensitivity in ('standard','hr','health','case','payroll')),
  employee_id uuid,
  site_id uuid,
  owner_id uuid references public.app_users(id),
  data jsonb not null default '{}'::jsonb check (octet_length(data::text) < 100000),
  version integer not null default 1,
  created_by uuid references public.app_users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  unique (organization_id, collection, reference),
  foreign key (organization_id, employee_id) references public.employees(organization_id, id) on delete set null (employee_id),
  foreign key (organization_id, site_id) references public.sites(organization_id, id) on delete set null (site_id)
);
create index suite_records_collection_idx on public.suite_records(organization_id, collection, status, created_at desc);
create index suite_records_employee_idx on public.suite_records(organization_id, employee_id) where employee_id is not null;
create index suite_records_site_idx on public.suite_records(organization_id, site_id) where site_id is not null;

-- Every earlier version is kept: contracts, assignment instructions, amendments and cases are never silently overwritten.
create table public.suite_record_history (
  id bigint generated always as identity primary key,
  organization_id uuid not null,
  record_id uuid not null,
  version integer not null,
  status text not null,
  data jsonb not null,
  changed_by uuid references public.app_users(id),
  changed_at timestamptz not null default now(),
  note text,
  foreign key (organization_id, record_id) references public.suite_records(organization_id, id) on delete cascade
);
create index suite_record_history_idx on public.suite_record_history(organization_id, record_id, version);

create or replace function public.suite_next_reference(p_organization_id uuid, p_collection text, p_prefix text)
returns text language plpgsql security invoker set search_path = '' as $$
declare n bigint;
begin
  insert into public.suite_counters(organization_id, collection, last_value) values (p_organization_id, p_collection, 1)
  on conflict (organization_id, collection) do update set last_value = public.suite_counters.last_value + 1
  returning last_value into n;
  return p_prefix || '-' || lpad(n::text, 5, '0');
end $$;

create or replace function public.suite_history_guard() returns trigger language plpgsql security invoker set search_path = '' as $$
begin raise exception 'Record history cannot be changed.'; end $$;
create trigger suite_record_history_guard before update or delete on public.suite_record_history for each row
  when (pg_trigger_depth() = 0) execute function public.suite_history_guard();

do $$
declare t text;
begin
  foreach t in array array['employees','employee_private','suite_counters','suite_records','suite_record_history'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop;
end $$;
grant usage, select on all sequences in schema public to service_role;
revoke all on function public.suite_next_reference(uuid, text, text) from public, anon, authenticated;
grant execute on function public.suite_next_reference(uuid, text, text) to service_role;
revoke all on function public.suite_history_guard() from public, anon, authenticated;
