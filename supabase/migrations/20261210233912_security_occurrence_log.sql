create function public.protect_occurrence_entries() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if old.record_type='occurrences' or (tg_op='UPDATE' and new.record_type='occurrences') then
   raise exception 'Occurrence entries are immutable';
 end if;
 if tg_op='DELETE' then return old; end if;
 return new;
end;
$$;
revoke all on function public.protect_occurrence_entries() from public,anon,authenticated;
create trigger protect_occurrence_entries before update or delete on public.operational_records
for each row execute function public.protect_occurrence_entries();

create function public.create_occurrence_entry(p_organization_id uuid,p_site_id uuid,p_actor_id uuid,p_request_id uuid,p_type text,p_text text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare member public.organization_members; author_name text; entry jsonb; existing public.operational_records; ref text; occurred timestamptz;
begin
 select * into member from public.organization_members where organization_id=p_organization_id and user_id=p_actor_id and not disabled;
 if not found or (member.role<>'admin' and cardinality(member.site_ids)>0 and not p_site_id=any(member.site_ids))
 or not exists(select 1 from public.sites where organization_id=p_organization_id and id=p_site_id and active)
 then raise exception 'Site membership required'; end if;
 if p_type not in ('General','Shift','Operational','Incident','Health and safety','Visitor') or char_length(btrim(p_text)) not between 1 and 10000 then raise exception 'Invalid occurrence';end if;
 select full_name into author_name from public.profiles where id=p_actor_id;
 if not found then raise exception 'Profile required';end if;
 ref:='OCC-'||p_request_id::text; occurred:=clock_timestamp();
 entry:=jsonb_build_object('id',ref,'ref',ref,'siteId',p_site_id::text,'authorId',p_actor_id::text,'by',coalesce(nullif(author_name,''),'Opero user'),'type',p_type,'text',btrim(p_text),'at',to_char(occurred at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
 insert into public.operational_records(organization_id,site_id,record_type,reference,payload,created_by,created_at)
 values(p_organization_id,p_site_id,'occurrences',ref,entry,p_actor_id,occurred)
 on conflict(organization_id,record_type,reference) do nothing;
 if found then
   insert into public.audit_events(organization_id,actor_id,action,record_type,record_id) values(p_organization_id,p_actor_id,'Occurrence recorded','occurrence',ref);
   return entry;
 end if;
 select * into existing from public.operational_records where organization_id=p_organization_id and record_type='occurrences' and reference=ref;
 if existing.created_by=p_actor_id and existing.site_id=p_site_id and existing.payload->>'text'=btrim(p_text) and existing.payload->>'type'=p_type then return existing.payload;end if;
 raise exception 'Occurrence reference conflict';
end;
$$;
revoke all on function public.create_occurrence_entry(uuid,uuid,uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.create_occurrence_entry(uuid,uuid,uuid,uuid,text,text) to service_role;
