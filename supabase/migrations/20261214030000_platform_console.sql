-- Platform Console: suspend/restore companies, an audit trail of every platform action, and a usage overview.
-- Nothing here is reachable by browsers: RLS is on, no grants for anon/authenticated, functions are service_role only.
alter table public.organizations
  add column if not exists suspended_at timestamptz,
  add column if not exists suspended_reason text check (suspended_reason is null or length(suspended_reason) <= 300),
  add column if not exists suspended_by uuid references public.app_users(id);

create table if not exists public.platform_audit (
  id uuid primary key default gen_random_uuid(),
  at timestamptz not null default now(),
  actor_id uuid not null references public.app_users(id),
  actor_email text not null,
  action text not null check (length(action) between 3 and 120),
  organization_id uuid references public.organizations(id) on delete set null,
  organization_name text,
  detail jsonb not null default '{}'::jsonb
);
alter table public.platform_audit enable row level security;
revoke all on public.platform_audit from public, anon, authenticated;
grant all on public.platform_audit to service_role;
create index if not exists platform_audit_at_idx on public.platform_audit(at desc);
create index if not exists platform_audit_org_idx on public.platform_audit(organization_id, at desc);

-- The audit trail cannot be edited or deleted, not even by the service role through the app.
create or replace function public.platform_audit_immutable() returns trigger language plpgsql security invoker set search_path='' as $$
begin
  if tg_op = 'UPDATE' and (new.id, new.at, new.actor_id, new.actor_email, new.action, new.detail) is not distinct from (old.id, old.at, old.actor_id, old.actor_email, old.action, old.detail) then return new; end if;
  raise exception 'The platform audit trail cannot be changed';
end;
$$;
drop trigger if exists platform_audit_immutable on public.platform_audit;
create trigger platform_audit_immutable before update or delete on public.platform_audit for each row execute function public.platform_audit_immutable();

create or replace function public.platform_company_overview()
returns table (id uuid, name text, slug text, created_at timestamptz, suspended_at timestamptz, suspended_reason text, plan text,
  members bigint, active_members bigint, sites bigint, incidents bigint, messages bigint, last_activity timestamptz)
language sql stable security invoker set search_path='' as $$
  select o.id, o.name, o.slug, o.created_at, o.suspended_at, o.suspended_reason, coalesce(e.plan, 'standard'),
    (select count(*) from public.organization_members m where m.organization_id = o.id),
    (select count(*) from public.organization_members m where m.organization_id = o.id and not m.disabled),
    (select count(*) from public.sites s where s.organization_id = o.id and s.active),
    (select count(*) from public.incidents i where i.organization_id = o.id),
    (select count(*) from public.chat_messages c where c.organization_id = o.id),
    (select max(a.occurred_at) from public.audit_events a where a.organization_id = o.id)
  from public.organizations o left join public.tenant_entitlements e on e.organization_id = o.id
  order by o.created_at;
$$;
revoke all on function public.platform_company_overview() from public, anon, authenticated;
grant execute on function public.platform_company_overview() to service_role;
revoke all on function public.platform_audit_immutable() from public, anon, authenticated;
