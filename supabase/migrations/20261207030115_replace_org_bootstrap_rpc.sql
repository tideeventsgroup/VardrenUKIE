alter table public.organizations
  add column created_by uuid not null references auth.users(id) on delete cascade;

drop policy "organizations_read_member" on public.organizations;
create policy "organizations_read_creator_or_member" on public.organizations for select to authenticated
  using (created_by = (select auth.uid()) or public.is_org_member(id));
create policy "organizations_create_self" on public.organizations for insert to authenticated
  with check (created_by = (select auth.uid()));
grant insert on public.organizations to authenticated;

drop policy "members_admin_manage" on public.organization_members;
create policy "members_bootstrap_or_admin_invite" on public.organization_members for insert to authenticated with check (
  (user_id = (select auth.uid()) and role = 'admin' and exists (
    select 1 from public.organizations organization_row
    where organization_row.id = organization_id and organization_row.created_by = (select auth.uid())
  ))
  or exists (
    select 1 from public.organization_members admin
    where admin.organization_id = organization_id and admin.user_id = (select auth.uid()) and admin.role = 'admin'
  )
);

drop function public.create_organization(text, text);
