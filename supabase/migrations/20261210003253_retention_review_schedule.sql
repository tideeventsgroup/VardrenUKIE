create extension if not exists pg_cron with schema pg_catalog;
create table public.retention_review_runs (
 organization_id uuid primary key references public.organizations(id),
 reviewed_at timestamptz not null,
 due_counts jsonb not null default '{}'::jsonb,
 held_count integer not null default 0
);
alter table public.retention_review_runs enable row level security;
revoke all on public.retention_review_runs from public, anon, authenticated;
grant select on public.retention_review_runs to service_role;

create function public.run_retention_reviews() returns void language sql security invoker set search_path='' as $$
 with cfg as (
   select o.id, coalesce(s.settings->'legalHolds','[]'::jsonb) as holds,
     coalesce((s.settings->'retention'->>'incidentDays')::integer,2190) as incidents,
     coalesce((s.settings->'retention'->>'notebookDays')::integer,2190) as notebook,
     coalesce((s.settings->'retention'->>'communicationsDays')::integer,730) as messages,
     coalesce((s.settings->'retention'->>'untaggedEvidenceDays')::integer,31) as untagged,
     coalesce((s.settings->'retention'->>'taggedEvidenceDays')::integer,474) as tagged
   from public.organizations o left join public.organization_settings s on s.organization_id=o.id
 ), due as (
   select c.id as org, 'incidents' as kind, i.reference, null::text as related, c.holds from cfg c join public.incidents i on i.organization_id=c.id and i.created_at <= now() - c.incidents * interval '1 day'
   union all
   select c.id, r.record_type, r.reference, coalesce(r.payload->>'incidentRef',r.payload->>'incident'),c.holds from cfg c join public.operational_records r on r.organization_id=c.id and ((r.record_type='notebook' and r.created_at <= now()-c.notebook*interval '1 day') or (r.record_type='messages' and r.created_at <= now()-c.messages*interval '1 day'))
   union all
   select c.id, 'evidence', e.reference, e.metadata->>'incident_ref', c.holds from cfg c join public.evidence_items e on e.organization_id=c.id and e.created_at <= now()-(case when cardinality(e.categories)>0 then c.tagged else c.untagged end)*interval '1 day'
 ), counted as (
   select org,kind,exists(select 1 from jsonb_array_elements(holds) h where h->>'reference'=due.reference or h->>'reference'=due.related) as held from due
 )
 insert into public.retention_review_runs(organization_id,reviewed_at,due_counts,held_count)
 select c.id,now(),jsonb_build_object('incidents',count(*) filter(where d.kind='incidents'),'notebook',count(*) filter(where d.kind='notebook'),'messages',count(*) filter(where d.kind='messages'),'evidence',count(*) filter(where d.kind='evidence')),count(*) filter(where d.held)::integer
 from cfg c left join counted d on d.org=c.id group by c.id
 on conflict(organization_id) do update set reviewed_at=excluded.reviewed_at,due_counts=excluded.due_counts,held_count=excluded.held_count;
$$;
revoke all on function public.run_retention_reviews() from public, anon, authenticated, service_role;
select cron.schedule('opero-retention-review','0 2 * * *','select public.run_retention_reviews()');
