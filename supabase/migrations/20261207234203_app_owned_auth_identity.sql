-- Opero identities are issued by the local auth server. Supabase remains a private data/file backend.
create table public.app_users (id uuid primary key, created_at timestamptz not null default now());
alter table public.app_users enable row level security;
insert into public.app_users(id) select id from auth.users on conflict do nothing;

do $$
declare fk record; definition text;
begin
 for fk in
  select c.conname,n.nspname,t.relname,pg_get_constraintdef(c.oid) as definition
  from pg_constraint c join pg_class t on t.oid=c.conrelid join pg_namespace n on n.oid=t.relnamespace
  where c.contype='f' and c.confrelid='auth.users'::regclass and n.nspname='public'
 loop
  definition := replace(fk.definition,'REFERENCES auth.users(id)','REFERENCES public.app_users(id)');
  execute format('alter table %I.%I drop constraint %I',fk.nspname,fk.relname,fk.conname);
  execute format('alter table %I.%I add constraint %I %s',fk.nspname,fk.relname,fk.conname,definition);
 end loop;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user();

-- Browser keys and old Supabase Auth sessions no longer access any application data.
revoke all on all tables in schema public from anon,authenticated;
revoke all on all functions in schema public from anon,authenticated;
revoke all on schema private from anon,authenticated;
do $$
declare p record;
begin
 for p in select policyname from pg_policies where schemaname='storage' and tablename='objects' and policyname like 'evidence_%'
 loop execute format('drop policy %I on storage.objects',p.policyname); end loop;
end $$;

-- Server-only clients enforce the local user's permissions before writes.
create or replace function public.enforce_operational_workflow() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if tg_op='UPDATE' and (new.record_type is distinct from old.record_type or new.reference is distinct from old.reference) then
  raise exception 'Record type and reference cannot be changed';
 end if;
 if tg_op='UPDATE' and new.record_type='notebook' and old.payload->>'state'='finalised' then
  if (new.payload-'amendments'-'sync'-'incidentRef') is distinct from (old.payload-'amendments'-'sync'-'incidentRef') then
   raise exception 'Finalised notebook entries cannot be rewritten; add an amendment';
  end if;
  if not (coalesce(new.payload->'amendments','[]'::jsonb) @> coalesce(old.payload->'amendments','[]'::jsonb)) then
   raise exception 'Existing amendments must be retained';
  end if;
 end if;
 if tg_op='UPDATE' and new.record_type='clinicalReports' and old.payload->'report'->>'state'<>'draft' then
  if (new.payload->'report'-'amendments'-'state') is distinct from (old.payload->'report'-'amendments'-'state') then
   raise exception 'Locked clinical reports cannot be rewritten; add an amendment';
  end if;
  if new.payload->'report'->>'state'='draft' then raise exception 'Locked clinical reports cannot become drafts'; end if;
  if not (coalesce(new.payload->'report'->'amendments','[]'::jsonb) @> coalesce(old.payload->'report'->'amendments','[]'::jsonb)) then
   raise exception 'Existing clinical amendments must be retained';
  end if;
 end if;
 return new;
end $$;

-- Local sessions authorize acknowledgments on the server; the source fields stay immutable.
create or replace function public.preserve_record_identity() returns trigger
language plpgsql set search_path='' as $$
begin
 if new.id is distinct from old.id or new.organization_id is distinct from old.organization_id then
  raise exception 'Record identity and organization cannot be changed';
 end if;
 if tg_table_name='evidence_items' then
  if new.owner_id is distinct from old.owner_id or new.storage_path is distinct from old.storage_path or new.sha256 is distinct from old.sha256
   or new.size_bytes is distinct from old.size_bytes or new.copy_type is distinct from old.copy_type then
   raise exception 'Original evidence identity, file and hash cannot be changed';
  end if;
 elsif tg_table_name='evidence_shares' then
  if new.evidence_id is distinct from old.evidence_id or new.requested_by is distinct from old.requested_by then
   raise exception 'Share evidence and requesting officer cannot be changed';
  end if;
 elsif tg_table_name='emergency_alerts' then
  if new.officer_id is distinct from old.officer_id or new.site_id is distinct from old.site_id or new.delivered_at is distinct from old.delivered_at then
   raise exception 'Emergency alert source cannot be changed';
  end if;
 end if;
 return new;
end $$;
