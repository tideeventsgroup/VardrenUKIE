create function private.can_use_evidence(target_org uuid) returns boolean
language sql stable security definer set search_path = '' as $$
 select (select auth.uid()) is not null and exists (
 select 1 from public.organization_members m where m.organization_id = target_org
 and m.user_id = (select auth.uid()) and (m.role in ('admin','supervisor') or 'evidence' = any(m.capabilities))
 );
$$;
revoke all on function private.can_use_evidence(uuid) from public, anon;
grant execute on function private.can_use_evidence(uuid) to authenticated;

drop policy evidence_org_select on public.evidence_items;
create policy evidence_org_select on public.evidence_items for select to authenticated using (
 private.can_use_evidence(organization_id) and
 (not ('Medical' = any(categories)) or public.can_access_operational_record(organization_id, 'medical'))
);
drop policy custody_org_select on public.evidence_custody_events;
create policy custody_org_select on public.evidence_custody_events for select to authenticated using (
 exists (select 1 from public.evidence_items e where e.id = evidence_custody_events.evidence_id and e.organization_id = evidence_custody_events.organization_id)
);
drop policy shares_org_select on public.evidence_shares;
create policy shares_org_select on public.evidence_shares for select to authenticated using (
 exists (select 1 from public.evidence_items e where e.id = evidence_shares.evidence_id and e.organization_id = evidence_shares.organization_id)
);

drop policy evidence_storage_read_org on storage.objects;
create policy evidence_storage_read_org on storage.objects for select to authenticated using (
 bucket_id = 'opero-evidence' and (
 exists (select 1 from public.evidence_items e where e.storage_path = storage.objects.name)
 or (
 (storage.foldername(name))[2] = (select auth.uid())::text and exists (
 select 1 from public.organization_members m where m.organization_id::text = (storage.foldername(storage.objects.name))[1]
 and m.user_id = (select auth.uid()) and private.can_use_evidence(m.organization_id)
 )
 )
 )
);
drop policy evidence_storage_upload_org on storage.objects;
create policy evidence_storage_upload_org on storage.objects for insert to authenticated with check (
 bucket_id = 'opero-evidence' and (storage.foldername(name))[2] = (select auth.uid())::text and exists (
 select 1 from public.organization_members m where m.organization_id::text = (storage.foldername(storage.objects.name))[1]
 and m.user_id = (select auth.uid()) and private.can_use_evidence(m.organization_id)
 )
);
