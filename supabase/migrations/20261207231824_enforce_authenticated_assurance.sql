create function private.session_verified() returns boolean
language sql stable security definer set search_path = '' as $$
 select (select auth.uid()) is not null and (
 coalesce((select auth.jwt())->>'aal','aal1') = 'aal2' or not exists (
 select 1 from auth.mfa_factors f where f.user_id = (select auth.uid()) and f.status = 'verified'
 )
 );
$$;
revoke all on function private.session_verified() from public, anon;
grant execute on function private.session_verified() to authenticated;
create policy require_verified_session on public.incidents as restrictive for all to authenticated using (private.session_verified()) with check (private.session_verified());
create policy require_verified_session on public.notebook_entries as restrictive for all to authenticated using (private.session_verified()) with check (private.session_verified());
create policy require_verified_session on public.form_submissions as restrictive for all to authenticated using (private.session_verified()) with check (private.session_verified());
create policy require_verified_session on public.operational_records as restrictive for all to authenticated using (private.session_verified()) with check (private.session_verified());
create policy require_verified_session on public.evidence_items as restrictive for all to authenticated using (private.session_verified()) with check (private.session_verified());
create policy require_verified_session on public.evidence_custody_events as restrictive for all to authenticated using (private.session_verified()) with check (private.session_verified());
create policy require_verified_session on public.evidence_shares as restrictive for all to authenticated using (private.session_verified()) with check (private.session_verified());
create policy require_verified_session on public.emergency_alerts as restrictive for all to authenticated using (private.session_verified()) with check (private.session_verified());
create policy require_verified_session on public.audit_events as restrictive for all to authenticated using (private.session_verified()) with check (private.session_verified());
create policy require_verified_session on public.shifts as restrictive for all to authenticated using (private.session_verified()) with check (private.session_verified());

create policy evidence_require_verified_session on storage.objects as restrictive for all to authenticated
 using (bucket_id <> 'opero-evidence' or private.session_verified())
 with check (bucket_id <> 'opero-evidence' or private.session_verified());

drop policy incidents_org_access on public.incidents;
create policy incidents_org_access on public.incidents for all to authenticated
 using (public.is_org_member(organization_id) and (category <> 'Safeguarding' or reported_by = (select auth.uid()) or private.has_org_role(organization_id, array['admin','supervisor'])))
 with check (public.is_org_member(organization_id) and (category <> 'Safeguarding' or reported_by = (select auth.uid()) or private.has_org_role(organization_id, array['admin','supervisor'])));

drop policy notebook_org_access on public.notebook_entries;
create policy notebook_org_access on public.notebook_entries for all to authenticated
 using (public.is_org_member(organization_id) and (recorded_by = (select auth.uid()) or private.has_org_role(organization_id, array['admin','supervisor'])))
 with check (public.is_org_member(organization_id) and (recorded_by = (select auth.uid()) or private.has_org_role(organization_id, array['admin','supervisor'])));

drop policy submissions_org_access on public.form_submissions;
create policy submissions_org_access on public.form_submissions for all to authenticated
 using (public.is_org_member(organization_id) and public.can_access_operational_payload(organization_id, 'submissions', jsonb_build_object('templateId',template_id)))
 with check (public.is_org_member(organization_id) and public.can_access_operational_payload(organization_id, 'submissions', jsonb_build_object('templateId',template_id)));

-- Only an alert's actual reporting officer may create it; supervisor updates remain separate.
drop policy incidents_org_access on public.incidents;
create policy incidents_read on public.incidents for select to authenticated
 using (public.is_org_member(organization_id) and (category <> 'Safeguarding' or reported_by = (select auth.uid()) or private.has_org_role(organization_id, array['admin','supervisor'])));
create policy incidents_insert on public.incidents for insert to authenticated
 with check (public.is_org_member(organization_id) and reported_by = (select auth.uid()));
create policy incidents_update on public.incidents for update to authenticated
 using (public.is_org_member(organization_id) and (reported_by = (select auth.uid()) or private.has_org_role(organization_id, array['admin','supervisor','controller'])))
 with check (public.is_org_member(organization_id) and (reported_by = (select auth.uid()) or private.has_org_role(organization_id, array['admin','supervisor','controller'])));
