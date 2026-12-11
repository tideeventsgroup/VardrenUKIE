-- Confidential submission ownership comes from the immutable author column.
create or replace function public.can_access_operational_payload(target_org uuid, target_type text, record_payload jsonb)
returns boolean language sql stable security invoker set search_path = '' as $$
 select public.can_access_operational_record(target_org, target_type) and (
 target_type <> 'submissions' or
 case when coalesce(record_payload->>'templateId', '') like 'med-%'
   or record_payload->>'templateId' in ('first-aid','medical-handover','patient-refusal')
 then public.can_access_operational_record(target_org, 'medical')
 else true end
 );
$$;
create policy confidential_submission_owner on public.operational_records as restrictive for all to authenticated
 using (
 record_type <> 'submissions' or coalesce(payload->>'templateId','') not in ('safeguarding','mental-health','witness-statement','officer-statement')
 or created_by = (select auth.uid()) or private.has_org_role(organization_id, array['admin','supervisor'])
 )
 with check (
 record_type <> 'submissions' or coalesce(payload->>'templateId','') not in ('safeguarding','mental-health','witness-statement','officer-statement')
 or created_by = (select auth.uid()) or private.has_org_role(organization_id, array['admin','supervisor'])
 );
create policy confidential_submission_owner on public.form_submissions as restrictive for all to authenticated
 using (
 template_id not in ('safeguarding','mental-health','witness-statement','officer-statement')
 or submitted_by = (select auth.uid()) or private.has_org_role(organization_id, array['admin','supervisor'])
 )
 with check (
 template_id not in ('safeguarding','mental-health','witness-statement','officer-statement')
 or submitted_by = (select auth.uid()) or private.has_org_role(organization_id, array['admin','supervisor'])
 );
drop policy audit_org_read on public.audit_events;
create policy audit_org_read on public.audit_events for select to authenticated using (
 public.is_org_member(organization_id) and (actor_id = (select auth.uid()) or private.has_org_role(organization_id, array['admin','supervisor','controller']))
 );
