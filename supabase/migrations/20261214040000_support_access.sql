-- Remote support: one-time, time-limited codes. A redeemed code gives ONE named person a temporary membership in ONE company.
-- The membership ends by itself (support_until) and is visible to that company's administrators like any other member.
create table public.support_codes (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  code_hash text not null unique,
  created_by uuid not null references public.app_users(id),
  created_at timestamptz not null default now(),
  redeem_before timestamptz not null,
  session_minutes integer not null check (session_minutes between 15 and 240),
  note text check (note is null or length(note) <= 200),
  redeemed_by uuid references public.app_users(id),
  redeemed_at timestamptz,
  session_until timestamptz,
  revoked_at timestamptz
);
alter table public.support_codes enable row level security;
revoke all on public.support_codes from public, anon, authenticated;
grant all on public.support_codes to service_role;
create index support_codes_org_idx on public.support_codes(organization_id, created_at desc);

alter table public.organization_members
  add column support_grant_id uuid references public.support_codes(id) on delete set null,
  add column support_until timestamptz;
create index organization_members_support_idx on public.organization_members(support_grant_id) where support_grant_id is not null;
