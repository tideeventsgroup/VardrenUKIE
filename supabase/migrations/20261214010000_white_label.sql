-- White-label: versioned tenant branding, assets, entitlements, audit, and per-organisation reference formats.
-- Same access pattern as the rest of Opero: RLS on, no policies, service role only.

create table public.tenant_entitlements (
 organization_id uuid primary key references public.organizations(id) on delete cascade,
 plan text not null default 'standard' check (plan in ('standard','professional','enterprise')),
 overrides jsonb not null default '{}'::jsonb,
 updated_by uuid,
 updated_at timestamptz not null default now()
);
insert into public.tenant_entitlements(organization_id, plan) select id, 'enterprise' from public.organizations on conflict do nothing;

create table public.tenant_brand_versions (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.organizations(id) on delete cascade,
 version integer not null check (version > 0),
 status text not null check (status in ('draft','published','archived')),
 config jsonb not null check (octet_length(config::text) < 60000),
 note text check (note is null or char_length(note) <= 300),
 created_by uuid,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 published_by uuid,
 published_at timestamptz,
 unique (organization_id, version)
);
create unique index tenant_brand_one_draft on public.tenant_brand_versions (organization_id) where status = 'draft';
create unique index tenant_brand_one_published on public.tenant_brand_versions (organization_id) where status = 'published';

create table public.tenant_brand_assets (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.organizations(id) on delete cascade,
 kind text not null check (kind in ('logo-light','logo-dark','icon','favicon','splash','client-logo')),
 path text not null,
 sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
 content_type text not null check (content_type in ('image/png','image/jpeg','image/webp')),
 size integer not null check (size between 1 and 400000),
 width integer not null check (width between 16 and 4096),
 height integer not null check (height between 16 and 4096),
 created_by uuid,
 created_at timestamptz not null default now()
);
create index tenant_brand_assets_org on public.tenant_brand_assets (organization_id, created_at desc);

create table public.tenant_brand_audit (
 id bigint generated always as identity primary key,
 organization_id uuid not null references public.organizations(id) on delete cascade,
 actor_id uuid,
 action text not null check (char_length(action) between 2 and 80),
 detail jsonb not null default '{}'::jsonb,
 at timestamptz not null default now()
);
create index tenant_brand_audit_org on public.tenant_brand_audit (organization_id, at desc);

create table public.tenant_reference_formats (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.organizations(id) on delete cascade,
 record_type text not null check (record_type ~ '^([A-Z]{3}|\*)$'),
 version integer not null check (version > 0),
 template text not null check (template ~ '^[A-Za-z0-9{}/_.-]{5,60}$' and template like '%{SEQ}%' and template like '%{TYPE}%'),
 sequence_length integer not null check (sequence_length between 4 and 9),
 org_code text check (org_code is null or org_code ~ '^[A-Z0-9]{2,6}$'),
 active boolean not null default true,
 created_by uuid,
 created_at timestamptz not null default now(),
 unique (organization_id, record_type, version)
);
create unique index tenant_reference_one_active on public.tenant_reference_formats (organization_id, record_type) where active;

alter table public.tenant_entitlements enable row level security;
alter table public.tenant_brand_versions enable row level security;
alter table public.tenant_brand_assets enable row level security;
alter table public.tenant_brand_audit enable row level security;
alter table public.tenant_reference_formats enable row level security;
revoke all on public.tenant_entitlements, public.tenant_brand_versions, public.tenant_brand_assets, public.tenant_brand_audit, public.tenant_reference_formats from public, anon, authenticated;
grant select, insert, update, delete on public.tenant_entitlements, public.tenant_brand_versions, public.tenant_brand_assets, public.tenant_reference_formats to service_role;
grant select, insert on public.tenant_brand_audit to service_role;
grant usage on all sequences in schema public to service_role;

-- Published and archived versions are history: they cannot be edited or deleted. Audit is append-only.
create function public.tenant_brand_guard() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_table_name = 'tenant_brand_audit' then raise exception 'Branding history is append-only.'; end if;
 if tg_op = 'DELETE' then
  if old.status = 'draft' then return old; end if;
  raise exception 'Published branding versions are kept.';
 end if;
 if old.status <> 'draft' and (new.config is distinct from old.config or new.version <> old.version or new.organization_id <> old.organization_id) then
  raise exception 'Published branding versions cannot be changed.';
 end if;
 if old.status = 'published' and new.status = 'draft' then raise exception 'A published version cannot go back to draft.'; end if;
 if old.status = 'archived' and new.status <> 'archived' then raise exception 'An archived version cannot be revived. Roll back to create a new version.'; end if;
 return new;
end;
$$;
create trigger tenant_brand_versions_guard before update or delete on public.tenant_brand_versions for each row execute function public.tenant_brand_guard();
create trigger tenant_brand_audit_guard before update or delete on public.tenant_brand_audit for each row execute function public.tenant_brand_guard();
revoke all on function public.tenant_brand_guard() from public, anon, authenticated;

create function public.brand_save_draft(p_organization_id uuid, p_config jsonb, p_actor uuid, p_note text) returns uuid
language plpgsql security invoker set search_path='' as $$
declare v_id uuid; v_next integer;
begin
 select id into v_id from public.tenant_brand_versions where organization_id = p_organization_id and status = 'draft' for update;
 if found then
  update public.tenant_brand_versions set config = p_config, note = p_note, updated_at = now() where id = v_id;
  return v_id;
 end if;
 perform pg_advisory_xact_lock(hashtext('brand:' || p_organization_id::text));
 select coalesce(max(version), 0) + 1 into v_next from public.tenant_brand_versions where organization_id = p_organization_id;
 insert into public.tenant_brand_versions(organization_id, version, status, config, note, created_by) values (p_organization_id, v_next, 'draft', p_config, p_note, p_actor) returning id into v_id;
 return v_id;
end;
$$;

create function public.brand_publish(p_organization_id uuid, p_actor uuid) returns integer
language plpgsql security invoker set search_path='' as $$
declare v_draft public.tenant_brand_versions;
begin
 perform pg_advisory_xact_lock(hashtext('brand:' || p_organization_id::text));
 select * into v_draft from public.tenant_brand_versions where organization_id = p_organization_id and status = 'draft' for update;
 if not found then raise exception 'There is no draft to publish.'; end if;
 update public.tenant_brand_versions set status = 'archived' where organization_id = p_organization_id and status = 'published';
 update public.tenant_brand_versions set status = 'published', published_by = p_actor, published_at = now(), updated_at = now() where id = v_draft.id;
 return v_draft.version;
end;
$$;

create function public.brand_rollback(p_organization_id uuid, p_target uuid, p_actor uuid) returns integer
language plpgsql security invoker set search_path='' as $$
declare v_target public.tenant_brand_versions; v_next integer;
begin
 perform pg_advisory_xact_lock(hashtext('brand:' || p_organization_id::text));
 select * into v_target from public.tenant_brand_versions where id = p_target and organization_id = p_organization_id and status in ('archived','published');
 if not found then raise exception 'That version is not available.'; end if;
 select coalesce(max(version), 0) + 1 into v_next from public.tenant_brand_versions where organization_id = p_organization_id;
 update public.tenant_brand_versions set status = 'archived' where organization_id = p_organization_id and status = 'published';
 insert into public.tenant_brand_versions(organization_id, version, status, config, note, created_by, published_by, published_at)
 values (p_organization_id, v_next, 'published', v_target.config, 'Rolled back to version ' || v_target.version, p_actor, p_actor, now());
 return v_next;
end;
$$;

-- Reference formats: one atomic sequence per organisation, type and year (or per type when the format has no year).
create function public.allocate_reference_v2(p_organization_id uuid, p_actor_id uuid, p_type text, p_default_org_code text, p_year integer, p_site_code text)
returns text language plpgsql security invoker set search_path='' as $$
declare f public.tenant_reference_formats; v_template text; v_len integer; v_org text; next_value bigint; v_seq_year integer; ref text;
begin
 if p_type !~ '^[A-Z]{3}$' or p_default_org_code !~ '^[A-Z0-9]{2,6}$' then raise exception 'Invalid reference request'; end if;
 perform 1 from public.organization_members where organization_id = p_organization_id and user_id = p_actor_id and not disabled;
 if not found then raise exception 'Active membership required'; end if;
 select * into f from public.tenant_reference_formats where organization_id = p_organization_id and record_type = p_type and active;
 if not found then select * into f from public.tenant_reference_formats where organization_id = p_organization_id and record_type = '*' and active; end if;
 v_template := coalesce(f.template, '{TYPE}-{ORG}-{YEAR}-{SEQ}');
 v_len := coalesce(f.sequence_length, 6);
 v_org := coalesce(f.org_code, p_default_org_code);
 if v_template like '%{SITE}%' and (p_site_code is null or p_site_code !~ '^[A-Z0-9-]{2,12}$') then raise exception 'A site is needed for this reference format'; end if;
 v_seq_year := case when v_template like '%{YEAR}%' then p_year else 2000 end;
 insert into public.reference_sequences(organization_id, record_type, year, last_value) values (p_organization_id, p_type, v_seq_year, 1)
 on conflict (organization_id, record_type, year) do update set last_value = public.reference_sequences.last_value + 1 returning last_value into next_value;
 ref := replace(replace(replace(replace(replace(v_template, '{TYPE}', p_type), '{ORG}', v_org), '{SITE}', coalesce(p_site_code, '')), '{YEAR}', p_year::text), '{SEQ}', lpad(next_value::text, v_len, '0'));
 insert into public.record_registry(organization_id, reference, record_type, record_year, record_sequence, allocated_by) values (p_organization_id, ref, p_type, p_year, next_value, p_actor_id);
 return ref;
end;
$$;

revoke all on function public.brand_save_draft(uuid, jsonb, uuid, text), public.brand_publish(uuid, uuid), public.brand_rollback(uuid, uuid, uuid), public.allocate_reference_v2(uuid, uuid, text, text, integer, text) from public, anon, authenticated;
grant execute on function public.brand_save_draft(uuid, jsonb, uuid, text), public.brand_publish(uuid, uuid), public.brand_rollback(uuid, uuid, uuid), public.allocate_reference_v2(uuid, uuid, text, text, integer, text) to service_role;
