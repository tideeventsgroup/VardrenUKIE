
create or replace function public.can_access_operational_record(target_org uuid, target_type text)
returns boolean
language sql stable security invoker set search_path = ''
as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = target_org and m.user_id = (select auth.uid()) and (
      target_type in ('notebook', 'tasks', 'briefings', 'patrols', 'occurrences', 'messages', 'staff', 'notifications', 'submissions', 'sync', 'evidenceLinks', 'problems', 'documents', 'channels', 'incidents')
      or m.role = 'admin'
      or (target_type = 'reviews' and m.role = 'supervisor')
      or (target_type = 'audit' and m.role in ('admin', 'supervisor', 'controller'))
      or (target_type = 'clinicalReports' and 'medical.clinical' = any(m.capabilities))
      or (target_type = 'medical' and ('medical.firstaid' = any(m.capabilities) or 'medical.clinical' = any(m.capabilities)))
      or (target_type in ('records', 'persons', 'vehicles') and 'records.persons' = any(m.capabilities))
      or (target_type = 'intel' and 'intel.read' = any(m.capabilities))
      or (target_type = 'exclusions' and 'records.persons' = any(m.capabilities))
    )
  );
$$;

create function public.can_access_operational_payload(target_org uuid, target_type text, record_payload jsonb)
returns boolean language sql stable security invoker set search_path = '' as $$
 select public.can_access_operational_record(target_org, target_type) and (
 target_type <> 'submissions' or
 (
   case when coalesce(record_payload->>'templateId', '') like 'med-%'
        or record_payload->>'templateId' in ('first-aid','medical-handover','patient-refusal')
   then public.can_access_operational_record(target_org, 'medical')
   when record_payload->>'templateId' in ('safeguarding','mental-health')
   then private.has_org_role(target_org, array['admin','supervisor']) or
        record_payload->>'createdBy' = (select auth.uid())::text
   else true end
 )
 );
$$;
revoke all on function public.can_access_operational_payload(uuid, text, jsonb) from public, anon;
grant execute on function public.can_access_operational_payload(uuid, text, jsonb) to authenticated;
drop policy operational_records_read on public.operational_records;
create policy operational_records_read on public.operational_records for select to authenticated
using (public.is_org_member(organization_id) and public.can_access_operational_payload(organization_id, record_type, payload))
;
drop policy operational_records_insert on public.operational_records;
create policy operational_records_insert on public.operational_records for insert to authenticated

with check (public.is_org_member(organization_id) and public.can_access_operational_payload(organization_id, record_type, payload) and created_by = (select auth.uid()));
drop policy operational_records_update on public.operational_records;
create policy operational_records_update on public.operational_records for update to authenticated
using (public.is_org_member(organization_id) and public.can_access_operational_payload(organization_id, record_type, payload))
with check (public.is_org_member(organization_id) and public.can_access_operational_payload(organization_id, record_type, payload));
drop policy operational_records_delete on public.operational_records;
create policy operational_records_delete on public.operational_records for delete to authenticated
using (public.is_org_member(organization_id) and public.can_access_operational_payload(organization_id, record_type, payload))
;
