create policy verified_session_insert on public.organization_members as restrictive for insert to authenticated with check (private.session_verified());
create policy verified_session_update on public.organization_members as restrictive for update to authenticated using (private.session_verified()) with check (private.session_verified());
create policy verified_session_insert on public.sites as restrictive for insert to authenticated with check (private.session_verified());
create policy verified_session_update on public.sites as restrictive for update to authenticated using (private.session_verified()) with check (private.session_verified());
create policy verified_session_insert on public.organizations as restrictive for insert to authenticated with check (private.session_verified());
create policy verified_session_update on public.organizations as restrictive for update to authenticated using (private.session_verified()) with check (private.session_verified());
