create index communication_reads_user_org_idx on public.communication_reads(user_id,organization_id);
create index organization_members_active_user_idx on public.organization_members(user_id,organization_id) where not disabled;
