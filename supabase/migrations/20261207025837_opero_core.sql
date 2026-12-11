-- Opero core schema. All operational data is tenant-scoped and protected by RLS.
create extension if not exists pgcrypto with schema extensions;

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  collar_number text,
  sia_licence text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.organization_members (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'officer' check (role in ('officer', 'supervisor', 'controller', 'admin')),
  capabilities text[] not null default '{}',
  created_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);

create table public.sites (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  code text not null,
  region text not null default '',
  address text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (organization_id, code),
  unique (organization_id, id)
);

create table public.shifts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  site_id uuid not null,
  officer_id uuid not null references auth.users(id),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'scheduled' check (status in ('scheduled', 'active', 'ended')),
  created_at timestamptz not null default now(),
  foreign key (organization_id, site_id) references public.sites(organization_id, id),
  check (ends_at > starts_at)
);

create table public.incidents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  site_id uuid not null,
  reference text not null,
  title text not null,
  category text not null,
  priority text not null default 'routine' check (priority in ('routine', 'urgent', 'critical')),
  status text not null default 'open' check (status in ('open', 'in-review', 'closed')),
  description text not null default '',
  location text not null default '',
  details jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now(),
  reported_by uuid not null references auth.users(id),
  assigned_to uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (organization_id, site_id) references public.sites(organization_id, id),
  unique (organization_id, reference),
  unique (organization_id, id)
);

create table public.notebook_entries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  site_id uuid not null,
  reference text not null,
  recorded_by uuid not null references auth.users(id),
  incident_id uuid,
  entry_type text not null default 'general',
  body text not null,
  location text not null default '',
  recorded_at timestamptz not null default now(),
  state text not null default 'draft' check (state in ('draft', 'finalised')),
  amendments jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  foreign key (organization_id, site_id) references public.sites(organization_id, id),
  foreign key (organization_id, incident_id) references public.incidents(organization_id, id),
  unique (organization_id, reference)
);

create table public.form_submissions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  site_id uuid not null,
  reference text not null,
  template_id text not null,
  title text not null,
  submitted_by uuid not null references auth.users(id),
  incident_id uuid,
  values jsonb not null default '{}'::jsonb,
  state text not null default 'draft' check (state in ('draft', 'queued', 'submitted', 'awaiting-approval', 'returned', 'handed-over')),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (organization_id, site_id) references public.sites(organization_id, id),
  foreign key (organization_id, incident_id) references public.incidents(organization_id, id),
  unique (organization_id, reference)
);

-- Flexible payloads back the existing form catalogue and operational modules without
-- forcing data from different workflows into an incompatible row shape.
create table public.operational_records (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  site_id uuid,
  record_type text not null,
  reference text not null,
  payload jsonb not null default '{}'::jsonb,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (organization_id, site_id) references public.sites(organization_id, id),
  unique (organization_id, record_type, reference)
);

create table public.evidence_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  site_id uuid not null,
  reference text not null,
  owner_id uuid not null references auth.users(id),
  incident_id uuid,
  storage_path text,
  title text not null,
  kind text not null check (kind in ('photo', 'cctv', 'bwv', 'document', 'receipt', 'statement', 'audio', 'external')),
  copy_type text not null default 'original' check (copy_type in ('original', 'working')),
  sha256 text,
  size_bytes bigint not null default 0 check (size_bytes >= 0),
  metadata jsonb not null default '{}'::jsonb,
  categories text[] not null default '{}',
  retention text,
  created_at timestamptz not null default now(),
  foreign key (organization_id, site_id) references public.sites(organization_id, id),
  foreign key (organization_id, incident_id) references public.incidents(organization_id, id),
  unique (organization_id, reference),
  unique (organization_id, id),
  unique (storage_path)
);

create table public.evidence_custody_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  evidence_id uuid not null,
  actor_id uuid not null references auth.users(id),
  action text not null,
  occurred_at timestamptz not null default now(),
  foreign key (organization_id, evidence_id) references public.evidence_items(organization_id, id) on delete cascade
);

create table public.evidence_shares (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  evidence_id uuid not null,
  requested_by uuid not null references auth.users(id),
  recipient text not null,
  police_force text not null,
  police_reference text,
  expires_at timestamptz not null,
  allow_download boolean not null default false,
  token_hash text unique,
  approved_by uuid references auth.users(id),
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (organization_id, evidence_id) references public.evidence_items(organization_id, id) on delete cascade
);

create table public.emergency_alerts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  site_id uuid not null,
  officer_id uuid not null references auth.users(id),
  location text,
  delivered_at timestamptz not null default now(),
  acknowledged_by uuid references auth.users(id),
  acknowledged_at timestamptz,
  foreign key (organization_id, site_id) references public.sites(organization_id, id),
  check ((acknowledged_by is null) = (acknowledged_at is null))
);

create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  actor_id uuid references auth.users(id),
  action text not null,
  record_type text not null,
  record_id text not null,
  reason text,
  occurred_at timestamptz not null default now()
);

create index incidents_site_created_idx on public.incidents (organization_id, site_id, created_at desc);
create index notebook_site_recorded_idx on public.notebook_entries (organization_id, site_id, recorded_at desc);
create index evidence_site_created_idx on public.evidence_items (organization_id, site_id, created_at desc);
create index operational_records_type_idx on public.operational_records (organization_id, record_type, created_at desc);

create function public.is_org_member(target_org uuid)
returns boolean
language sql stable security invoker set search_path = ''
as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = target_org and m.user_id = (select auth.uid())
  );
$$;

create function public.can_access_operational_record(target_org uuid, target_type text)
returns boolean
language sql stable security invoker set search_path = ''
as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = target_org and m.user_id = (select auth.uid()) and (
      target_type not in ('medical', 'records', 'persons', 'vehicles', 'intel', 'reviews', 'exclusions', 'audit')
      or m.role = 'admin'
      or (target_type = 'reviews' and m.role = 'supervisor')
      or (target_type = 'audit' and m.role in ('admin', 'supervisor', 'controller'))
      or (target_type = 'medical' and ('medical.firstaid' = any(m.capabilities) or 'medical.clinical' = any(m.capabilities)))
      or (target_type in ('records', 'persons', 'vehicles') and 'records.persons' = any(m.capabilities))
      or (target_type = 'intel' and 'intel.read' = any(m.capabilities))
      or (target_type = 'exclusions' and 'records.persons' = any(m.capabilities))
    )
  );
$$;
revoke all on function public.can_access_operational_record(uuid, text) from public, anon;
grant execute on function public.can_access_operational_record(uuid, text) to authenticated;

create function public.create_organization(org_name text, org_slug text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare new_id uuid;
begin
  if (select auth.uid()) is null then raise exception 'Authentication required'; end if;
  if length(trim(org_name)) not between 2 and 120 or org_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
    raise exception 'Invalid organization name or code';
  end if;
  insert into public.organizations (name, slug) values (trim(org_name), org_slug) returning id into new_id;
  insert into public.organization_members (organization_id, user_id, role) values (new_id, (select auth.uid()), 'admin');
  return new_id;
end;
$$;
revoke all on function public.create_organization(text, text) from public, anon;
grant execute on function public.create_organization(text, text) to authenticated;

create function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.organization_members enable row level security;
alter table public.sites enable row level security;
alter table public.shifts enable row level security;
alter table public.incidents enable row level security;
alter table public.notebook_entries enable row level security;
alter table public.form_submissions enable row level security;
alter table public.operational_records enable row level security;
alter table public.evidence_items enable row level security;
alter table public.evidence_custody_events enable row level security;
alter table public.evidence_shares enable row level security;
alter table public.emergency_alerts enable row level security;
alter table public.audit_events enable row level security;

create policy "profiles_select_self" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "profiles_update_self" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "organizations_read_member" on public.organizations for select to authenticated using (public.is_org_member(id));
create policy "members_read_same_org" on public.organization_members for select to authenticated using (user_id = (select auth.uid()));
create policy "members_admin_manage" on public.organization_members for insert to authenticated with check (
  exists (select 1 from public.organization_members admin where admin.organization_id = organization_id and admin.user_id = (select auth.uid()) and admin.role = 'admin')
);
create policy "members_admin_update" on public.organization_members for update to authenticated using (
  exists (select 1 from public.organization_members admin where admin.organization_id = organization_id and admin.user_id = (select auth.uid()) and admin.role = 'admin')
) with check (
  exists (select 1 from public.organization_members admin where admin.organization_id = organization_id and admin.user_id = (select auth.uid()) and admin.role = 'admin')
);

create policy "sites_read_member" on public.sites for select to authenticated using (public.is_org_member(organization_id));
create policy "sites_admin_insert" on public.sites for insert to authenticated with check (
  exists (select 1 from public.organization_members m where m.organization_id = organization_id and m.user_id = (select auth.uid()) and m.role = 'admin')
);
create policy "sites_admin_update" on public.sites for update to authenticated using (
  exists (select 1 from public.organization_members m where m.organization_id = organization_id and m.user_id = (select auth.uid()) and m.role = 'admin')
) with check (
  exists (select 1 from public.organization_members m where m.organization_id = organization_id and m.user_id = (select auth.uid()) and m.role = 'admin')
);

create policy "shifts_org_access" on public.shifts for all to authenticated using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));
create policy "incidents_org_access" on public.incidents for all to authenticated using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));
create policy "notebook_org_access" on public.notebook_entries for all to authenticated using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));
create policy "submissions_org_access" on public.form_submissions for all to authenticated using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));
create policy "operational_records_read" on public.operational_records for select to authenticated using (public.is_org_member(organization_id) and public.can_access_operational_record(organization_id, record_type));
create policy "operational_records_insert" on public.operational_records for insert to authenticated with check (public.is_org_member(organization_id) and public.can_access_operational_record(organization_id, record_type) and created_by = (select auth.uid()));
create policy "operational_records_update" on public.operational_records for update to authenticated using (public.is_org_member(organization_id) and public.can_access_operational_record(organization_id, record_type)) with check (public.is_org_member(organization_id) and public.can_access_operational_record(organization_id, record_type));
create policy "operational_records_delete" on public.operational_records for delete to authenticated using (public.is_org_member(organization_id) and public.can_access_operational_record(organization_id, record_type));
create policy "evidence_org_select" on public.evidence_items for select to authenticated using (public.is_org_member(organization_id));
create policy "evidence_member_insert" on public.evidence_items for insert to authenticated with check (
  public.is_org_member(organization_id) and owner_id = (select auth.uid()) and
  (storage_path is null or storage_path like (organization_id::text || '/' || (select auth.uid())::text || '/%'))
);
create policy "evidence_supervisor_update" on public.evidence_items for update to authenticated using (
  owner_id = (select auth.uid()) or exists (select 1 from public.organization_members m where m.organization_id = organization_id and m.user_id = (select auth.uid()) and m.role in ('admin', 'supervisor'))
) with check (
  public.is_org_member(organization_id) and (owner_id = (select auth.uid()) or exists (select 1 from public.organization_members m where m.organization_id = organization_id and m.user_id = (select auth.uid()) and m.role in ('admin', 'supervisor')))
);
create policy "custody_org_select" on public.evidence_custody_events for select to authenticated using (public.is_org_member(organization_id));
create policy "custody_member_insert" on public.evidence_custody_events for insert to authenticated with check (public.is_org_member(organization_id) and actor_id = (select auth.uid()));
create policy "shares_org_select" on public.evidence_shares for select to authenticated using (public.is_org_member(organization_id));
create policy "shares_member_request" on public.evidence_shares for insert to authenticated with check (
  public.is_org_member(organization_id) and requested_by = (select auth.uid()) and
  (approved_by is null or exists (select 1 from public.organization_members m where m.organization_id = organization_id and m.user_id = (select auth.uid()) and m.role in ('admin', 'supervisor')))
);
create policy "shares_supervisor_update" on public.evidence_shares for update to authenticated using (
  exists (select 1 from public.organization_members m where m.organization_id = organization_id and m.user_id = (select auth.uid()) and m.role in ('admin', 'supervisor'))
) with check (public.is_org_member(organization_id));
create policy "emergency_member_insert" on public.emergency_alerts for insert to authenticated with check (
  public.is_org_member(organization_id) and officer_id = (select auth.uid()) and acknowledged_by is null and acknowledged_at is null
);
create policy "emergency_org_read" on public.emergency_alerts for select to authenticated using (public.is_org_member(organization_id));
create policy "emergency_control_ack" on public.emergency_alerts for update to authenticated using (
  exists (select 1 from public.organization_members m where m.organization_id = organization_id and m.user_id = (select auth.uid()) and m.role in ('admin', 'supervisor', 'controller'))
) with check (public.is_org_member(organization_id));
create policy "audit_org_read" on public.audit_events for select to authenticated using (public.is_org_member(organization_id));
create policy "audit_member_insert" on public.audit_events for insert to authenticated with check (public.is_org_member(organization_id) and actor_id = (select auth.uid()));

create function public.audit_incident_change()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.audit_events (organization_id, actor_id, action, record_type, record_id)
  values (new.organization_id, (select auth.uid()), case when tg_op = 'INSERT' then 'created' else 'updated' end, 'incident', new.reference);
  return new;
end;
$$;
revoke all on function public.audit_incident_change() from public, anon, authenticated;
create trigger incidents_audit_log
  after insert or update on public.incidents
  for each row execute function public.audit_incident_change();

create function public.audit_operational_record_change()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare row_data record;
begin
  if tg_op = 'DELETE' then row_data := old; else row_data := new; end if;
  insert into public.audit_events (organization_id, actor_id, action, record_type, record_id)
  values (row_data.organization_id, (select auth.uid()), lower(tg_op), row_data.record_type, row_data.reference);
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function public.audit_operational_record_change() from public, anon, authenticated;
create trigger operational_records_audit_log
  after insert or update or delete on public.operational_records
  for each row execute function public.audit_operational_record_change();

create function public.audit_evidence_custody_change()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare evidence_ref text;
begin
  select reference into evidence_ref from public.evidence_items where id = new.evidence_id;
  insert into public.audit_events (organization_id, actor_id, action, record_type, record_id)
  values (new.organization_id, new.actor_id, new.action, 'evidence', coalesce(evidence_ref, new.evidence_id::text));
  return new;
end;
$$;
revoke all on function public.audit_evidence_custody_change() from public, anon, authenticated;
create trigger evidence_custody_audit_log
  after insert on public.evidence_custody_events
  for each row execute function public.audit_evidence_custody_change();

create function public.preserve_operational_record_origin()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.created_by := old.created_by;
  new.created_at := old.created_at;
  new.updated_at := now();
  return new;
end;
$$;
create trigger operational_records_preserve_origin
  before update on public.operational_records
  for each row execute function public.preserve_operational_record_origin();

revoke all on all tables in schema public from anon;
grant select on public.profiles, public.organizations, public.organization_members, public.sites,
  public.shifts, public.incidents, public.notebook_entries, public.form_submissions,
  public.operational_records, public.evidence_items, public.evidence_custody_events,
  public.evidence_shares, public.emergency_alerts, public.audit_events to authenticated;
grant update on public.profiles, public.incidents, public.notebook_entries, public.form_submissions,
  public.operational_records, public.evidence_items, public.evidence_shares, public.emergency_alerts to authenticated;
grant insert on public.organization_members, public.sites, public.shifts, public.incidents,
  public.notebook_entries, public.form_submissions, public.operational_records, public.evidence_items,
  public.evidence_custody_events, public.evidence_shares, public.emergency_alerts, public.audit_events to authenticated;
grant delete on public.operational_records to authenticated;

-- Audit and evidence custody are append-only from the client.
revoke update, delete on public.evidence_custody_events, public.audit_events from authenticated, anon;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('opero-evidence', 'opero-evidence', false, 52428800, array['image/*', 'video/*', 'audio/*', 'application/pdf', 'text/plain'])
on conflict (id) do nothing;

create policy "evidence_storage_read_org" on storage.objects for select to authenticated using (
  bucket_id = 'opero-evidence' and exists (
    select 1 from public.organization_members m
    where m.organization_id::text = (storage.foldername(name))[1] and m.user_id = (select auth.uid())
  )
);
create policy "evidence_storage_upload_org" on storage.objects for insert to authenticated with check (
  bucket_id = 'opero-evidence' and (storage.foldername(name))[2] = (select auth.uid())::text and exists (
    select 1 from public.organization_members m
    where m.organization_id::text = (storage.foldername(name))[1] and m.user_id = (select auth.uid())
  )
);
create policy "evidence_storage_update_owner" on storage.objects for update to authenticated using (
  bucket_id = 'opero-evidence' and owner_id = (select auth.uid())::text
) with check (bucket_id = 'opero-evidence' and owner_id = (select auth.uid())::text);
create policy "evidence_storage_delete_admin" on storage.objects for delete to authenticated using (
  bucket_id = 'opero-evidence' and exists (
    select 1 from public.organization_members m
    where m.organization_id::text = (storage.foldername(name))[1] and m.user_id = (select auth.uid()) and m.role = 'admin'
  )
);
