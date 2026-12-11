-- Qualify every correlated tenant key; unqualified keys previously bound to the inner table.
drop policy members_bootstrap_or_admin_invite on public.organization_members;
create policy members_bootstrap_or_admin_invite on public.organization_members for insert to authenticated with check (
  (user_id = (select auth.uid()) and role = 'admin' and exists (
    select 1 from public.organizations o where o.id = organization_members.organization_id and o.created_by = (select auth.uid())
  )) or exists (
    select 1 from public.organization_members a where a.organization_id = organization_members.organization_id and a.user_id = (select auth.uid()) and a.role = 'admin'
  )
);
drop policy members_admin_update on public.organization_members;
create policy members_admin_update on public.organization_members for update to authenticated using (exists (select 1 from public.organization_members m where m.organization_id = organization_members.organization_id and m.user_id = (select auth.uid()) and m.role in ('admin'))) with check (exists (select 1 from public.organization_members m where m.organization_id = organization_members.organization_id and m.user_id = (select auth.uid()) and m.role in ('admin')));
drop policy sites_admin_insert on public.sites;
create policy sites_admin_insert on public.sites for insert to authenticated with check (exists (select 1 from public.organization_members m where m.organization_id = sites.organization_id and m.user_id = (select auth.uid()) and m.role in ('admin')));
drop policy sites_admin_update on public.sites;
create policy sites_admin_update on public.sites for update to authenticated using (exists (select 1 from public.organization_members m where m.organization_id = sites.organization_id and m.user_id = (select auth.uid()) and m.role in ('admin'))) with check (exists (select 1 from public.organization_members m where m.organization_id = sites.organization_id and m.user_id = (select auth.uid()) and m.role in ('admin')));
drop policy evidence_supervisor_update on public.evidence_items;
create policy evidence_supervisor_update on public.evidence_items for update to authenticated using (public.is_org_member(evidence_items.organization_id) and (owner_id = (select auth.uid()) or exists (select 1 from public.organization_members m where m.organization_id = evidence_items.organization_id and m.user_id = (select auth.uid()) and m.role in ('admin', 'supervisor')))) with check (public.is_org_member(evidence_items.organization_id) and (owner_id = (select auth.uid()) or exists (select 1 from public.organization_members m where m.organization_id = evidence_items.organization_id and m.user_id = (select auth.uid()) and m.role in ('admin', 'supervisor'))));
drop policy shares_supervisor_update on public.evidence_shares;
create policy shares_supervisor_update on public.evidence_shares for update to authenticated using (exists (select 1 from public.organization_members m where m.organization_id = evidence_shares.organization_id and m.user_id = (select auth.uid()) and m.role in ('admin', 'supervisor'))) with check (exists (select 1 from public.organization_members m where m.organization_id = evidence_shares.organization_id and m.user_id = (select auth.uid()) and m.role in ('admin', 'supervisor')));
drop policy emergency_control_ack on public.emergency_alerts;
create policy emergency_control_ack on public.emergency_alerts for update to authenticated using (exists (select 1 from public.organization_members m where m.organization_id = emergency_alerts.organization_id and m.user_id = (select auth.uid()) and m.role in ('admin', 'supervisor', 'controller'))) with check (exists (select 1 from public.organization_members m where m.organization_id = emergency_alerts.organization_id and m.user_id = (select auth.uid()) and m.role in ('admin', 'supervisor', 'controller')));
drop policy shares_member_request on public.evidence_shares;
create policy shares_member_request on public.evidence_shares for insert to authenticated with check (
 public.is_org_member(organization_id) and requested_by = (select auth.uid()) and
 (approved_by is null or (approved_by = (select auth.uid()) and exists (select 1 from public.organization_members m where m.organization_id = evidence_shares.organization_id and m.user_id = (select auth.uid()) and m.role in ('admin', 'supervisor'))))
);
grant update on public.sites, public.organization_members to authenticated;

-- Original files cannot be replaced. Redaction must create a separate file.
drop policy evidence_storage_update_owner on storage.objects;

create function public.preserve_record_identity() returns trigger
language plpgsql set search_path = '' as $$
begin
 if new.id is distinct from old.id or new.organization_id is distinct from old.organization_id then
   raise exception 'Record identity and organization cannot be changed';
 end if;
 if tg_table_name = 'evidence_items' then
   if new.owner_id is distinct from old.owner_id or new.storage_path is distinct from old.storage_path
     or new.sha256 is distinct from old.sha256 or new.size_bytes is distinct from old.size_bytes
     or new.copy_type is distinct from old.copy_type then
     raise exception 'Original evidence identity, file and hash cannot be changed';
   end if;
 elsif tg_table_name = 'evidence_shares' then
   if new.evidence_id is distinct from old.evidence_id or new.requested_by is distinct from old.requested_by then
     raise exception 'Share evidence and requesting officer cannot be changed';
   end if;
 elsif tg_table_name = 'emergency_alerts' then
   if new.officer_id is distinct from old.officer_id or new.site_id is distinct from old.site_id
     or new.delivered_at is distinct from old.delivered_at then
     raise exception 'Emergency alert source cannot be changed';
   end if;
   if new.acknowledged_by is not null and new.acknowledged_by is distinct from (select auth.uid()) then
     raise exception 'Acknowledge alerts as yourself';
   end if;
 end if;
 return new;
end;
$$;
create trigger evidence_items_preserve_identity before update on public.evidence_items for each row execute function public.preserve_record_identity();
create trigger evidence_shares_preserve_identity before update on public.evidence_shares for each row execute function public.preserve_record_identity();
create trigger emergency_alerts_preserve_identity before update on public.emergency_alerts for each row execute function public.preserve_record_identity();
create trigger incidents_preserve_identity before update on public.incidents for each row execute function public.preserve_record_identity();
create trigger sites_preserve_identity before update on public.sites for each row execute function public.preserve_record_identity();
create trigger operational_records_preserve_identity before update on public.operational_records for each row execute function public.preserve_record_identity();
revoke all on function public.preserve_record_identity() from public, anon, authenticated;
