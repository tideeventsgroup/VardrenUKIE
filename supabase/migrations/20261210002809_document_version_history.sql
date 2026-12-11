create table public.document_versions (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.organizations(id),
 document_id uuid not null references public.operational_records(id),
 reference text not null,
 snapshot jsonb not null,
 archived_at timestamptz not null default now()
);
alter table public.document_versions enable row level security;
revoke all on public.document_versions from public, anon, authenticated;
grant select, insert on public.document_versions to service_role;
create index document_versions_lookup on public.document_versions(organization_id, document_id, archived_at desc);

create function public.archive_document_version() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if old.record_type='documents' and old.payload is distinct from new.payload then
   insert into public.document_versions (organization_id,document_id,reference,snapshot)
   values (old.organization_id,old.id,old.reference,old.payload);
 end if;
 return new;
end;
$$;
revoke all on function public.archive_document_version() from public, anon, authenticated;
create trigger archive_document_before_update before update of payload on public.operational_records
for each row execute function public.archive_document_version();
