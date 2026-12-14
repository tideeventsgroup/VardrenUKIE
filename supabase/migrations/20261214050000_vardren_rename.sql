-- Rename the platform from Opero to Vardren: private tables, their indexes and constraints, and the evidence bucket.
do $$
declare t text; r record;
begin
  foreach t in array array['recovery','limits','devices','pins','session_locks','stepups','integration_secrets','demo_requests'] loop
    if to_regclass('public.opero_' || t) is not null then
      if to_regclass('public.vardren_' || t) is null then
        execute format('alter table public.%I rename to %I', 'opero_' || t, 'vardren_' || t);
      else
        execute format('drop table public.%I', 'opero_' || t);
      end if;
    end if;
  end loop;
  for r in select c.conname, c.conrelid::regclass::text as tbl from pg_constraint c join pg_namespace n on n.oid = c.connamespace where n.nspname = 'public' and c.conname like 'opero\_%' loop
    execute format('alter table %s rename constraint %I to %I', r.tbl, r.conname, replace(r.conname, 'opero_', 'vardren_'));
  end loop;
  for r in select indexname from pg_indexes where schemaname = 'public' and indexname like 'opero\_%' loop
    execute format('alter index public.%I rename to %I', r.indexname, replace(r.indexname, 'opero_', 'vardren_'));
  end loop;
end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vardren-evidence', 'vardren-evidence', false, 52428800, array['image/*','video/*','audio/*','application/pdf','text/plain'])
on conflict (id) do nothing;

-- Functions that mention the old name: the chat purge switch and the default author label.
do $$
declare r record; def text;
begin
  for r in select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.prokind = 'f' and p.prosrc ilike '%opero%' loop
    def := replace(replace(pg_get_functiondef(r.oid), 'opero.chat_purge', 'vardren.chat_purge'), 'Opero user', 'Vardren user');
    execute def;
  end loop;
end $$;
