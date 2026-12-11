-- Server-side reference engine: one atomic sequence per organisation, record type and year.
create table if not exists public.reference_sequences (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  record_type text not null check (record_type ~ '^[A-Z]{3}$'),
  year integer not null check (year between 2000 and 2999),
  last_value bigint not null default 0 check (last_value >= 0),
  primary key (organization_id, record_type, year)
);
create table if not exists public.record_registry (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  reference text not null,
  record_type text not null,
  record_year integer not null,
  record_sequence bigint not null,
  allocated_by uuid not null,
  allocated_at timestamptz not null default now(),
  voided_at timestamptz,
  primary key (organization_id, reference)
);
create table if not exists public.record_links (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  from_reference text not null,
  to_reference text not null,
  relation text not null default 'related' check (relation ~ '^[a-z-]{2,40}$'),
  created_by uuid not null,
  created_at timestamptz not null default now(),
  primary key (organization_id, from_reference, to_reference, relation),
  check (from_reference <> to_reference)
);
alter table public.reference_sequences enable row level security;
alter table public.record_registry enable row level security;
alter table public.record_links enable row level security;
revoke all on public.reference_sequences, public.record_registry, public.record_links from anon, authenticated;

create or replace function public.allocate_reference(p_organization_id uuid, p_actor_id uuid, p_type text, p_org_code text, p_year integer)
returns text language plpgsql security invoker set search_path='' as $$
declare next_value bigint; ref text;
begin
 if p_type !~ '^[A-Z]{3}$' or p_org_code !~ '^[A-Z0-9]{2,6}$' then raise exception 'Invalid reference request';end if;
 perform 1 from public.organization_members where organization_id=p_organization_id and user_id=p_actor_id and not disabled;
 if not found then raise exception 'Active membership required';end if;
 insert into public.reference_sequences(organization_id,record_type,year,last_value) values(p_organization_id,p_type,p_year,1)
 on conflict(organization_id,record_type,year) do update set last_value=public.reference_sequences.last_value+1
 returning last_value into next_value;
 ref:=p_type||'-'||p_org_code||'-'||p_year||'-'||lpad(next_value::text,6,'0');
 insert into public.record_registry(organization_id,reference,record_type,record_year,record_sequence,allocated_by) values(p_organization_id,ref,p_type,p_year,next_value,p_actor_id);
 return ref;
end;
$$;
revoke all on function public.allocate_reference(uuid,uuid,text,text,integer) from public,anon,authenticated;
grant execute on function public.allocate_reference(uuid,uuid,text,text,integer) to service_role;
