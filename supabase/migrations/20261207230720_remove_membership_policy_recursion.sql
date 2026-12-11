-- Internal helpers avoid recursive membership policies. The private schema is not exposed through the Data API.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create function private.has_org_role(target_org uuid, allowed_roles text[]) returns boolean
language sql stable security definer set search_path = '' as $$
 select (select auth.uid()) is not null and exists (
 select 1 from public.organization_members m where m.organization_id = target_org
 and m.user_id = (select auth.uid()) and m.role = any(allowed_roles)
 );
$$;
create function private.owns_org(target_org uuid) returns boolean
language sql stable security definer set search_path = '' as $$
 select (select auth.uid()) is not null and exists (
 select 1 from public.organizations o where o.id = target_org and o.created_by = (select auth.uid())
 );
$$;
revoke all on function private.has_org_role(uuid, text[]), private.owns_org(uuid) from public, anon;
grant execute on function private.has_org_role(uuid, text[]), private.owns_org(uuid) to authenticated;

drop policy members_bootstrap_or_admin_invite on public.organization_members;
create policy members_bootstrap_or_admin_invite on public.organization_members for insert to authenticated with check (
 (user_id = (select auth.uid()) and role = 'admin' and private.owns_org(organization_id))
 or private.has_org_role(organization_id, array['admin'])
);
drop policy members_admin_update on public.organization_members;
create policy members_admin_update on public.organization_members for update to authenticated
 using (private.has_org_role(organization_id, array['admin']))
 with check (private.has_org_role(organization_id, array['admin']));
