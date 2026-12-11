-- Membership, never user-editable payload metadata, authorizes sensitive operations.
create or replace function public.can_access_operational_payload(target_org uuid, target_type text, record_payload jsonb)
returns boolean language sql stable security invoker set search_path = '' as $$
 select public.can_access_operational_record(target_org, target_type) and (
 target_type <> 'submissions' or
 case when coalesce(record_payload->>'templateId', '') like 'med-%'
   or record_payload->>'templateId' in ('first-aid','medical-handover','patient-refusal')
 then public.can_access_operational_record(target_org, 'medical')
 when record_payload->>'templateId' in ('safeguarding','mental-health')
 then private.has_org_role(target_org, array['admin','supervisor'])
 else true end
 );
$$;

create function public.enforce_operational_workflow() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare has_approval boolean;
begin
 if tg_op = 'UPDATE' and (
 new.record_type is distinct from old.record_type or new.reference is distinct from old.reference
 ) then raise exception 'Record type and reference cannot be changed'; end if;

 if new.record_type = 'intel' then
  select private.has_org_role(new.organization_id, array['admin','supervisor']) or exists (
   select 1 from public.organization_members m where m.organization_id = new.organization_id
   and m.user_id = (select auth.uid()) and 'intel.approve' = any(m.capabilities)
  ) into has_approval;
  if not has_approval then
   if not exists (select 1 from public.organization_members m where m.organization_id = new.organization_id
    and m.user_id = (select auth.uid()) and 'intel.write' = any(m.capabilities)) then
      raise exception 'Intelligence write permission required';
   end if;
   if (tg_op = 'INSERT' and new.payload->>'status' <> 'pending') or
      (tg_op = 'UPDATE' and new.payload->>'status' is distinct from old.payload->>'status') then
      raise exception 'Intelligence approval permission required';
   end if;
  end if;
 end if;

 if tg_op = 'UPDATE' and new.record_type = 'notebook' and old.payload->>'state' = 'finalised' then
   if (new.payload - 'amendments' - 'sync' - 'incidentRef') is distinct from
      (old.payload - 'amendments' - 'sync' - 'incidentRef') then
     raise exception 'Finalised notebook entries cannot be rewritten; add an amendment';
   end if;
   if not (coalesce(new.payload->'amendments', '[]'::jsonb) @> coalesce(old.payload->'amendments', '[]'::jsonb)) then
     raise exception 'Existing amendments must be retained';
   end if;
 end if;
 if tg_op = 'UPDATE' and new.record_type = 'clinicalReports' and old.payload->'report'->>'state' <> 'draft' then
   if (new.payload->'report' - 'amendments' - 'state') is distinct from
      (old.payload->'report' - 'amendments' - 'state') then
     raise exception 'Locked clinical reports cannot be rewritten; add an amendment';
   end if;
   if new.payload->'report'->>'state' = 'draft' then raise exception 'Locked clinical reports cannot become drafts'; end if;
   if new.payload->'report'->>'state' is distinct from old.payload->'report'->>'state' and not exists (
     select 1 from public.organization_members m where m.organization_id = new.organization_id
     and m.user_id = (select auth.uid()) and 'medical.review' = any(m.capabilities)
   ) then raise exception 'Clinical review permission required'; end if;
   if not (coalesce(new.payload->'report'->'amendments', '[]'::jsonb) @> coalesce(old.payload->'report'->'amendments', '[]'::jsonb)) then
     raise exception 'Existing clinical amendments must be retained';
   end if;
 end if;
 return new;
end;
$$;
revoke all on function public.enforce_operational_workflow() from public, anon, authenticated;
create trigger operational_workflow_rules before insert or update on public.operational_records
for each row execute function public.enforce_operational_workflow();
