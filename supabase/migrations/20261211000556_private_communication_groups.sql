create function public.communication_participant_allowed(channel jsonb,actor uuid) returns boolean language plpgsql immutable security invoker set search_path='' as $$
declare count_members integer; distinct_members integer;
begin
 if channel->>'kind'<>'direct' and not (channel->>'kind'='group' and channel ? 'participantIds') then return true;end if;
 if jsonb_typeof(channel->'participantIds') is distinct from 'array' then return false;end if;
 count_members:=jsonb_array_length(channel->'participantIds');
 if (channel->>'kind'='direct' and count_members<>2) or (channel->>'kind'='group' and (count_members<2 or count_members>30)) then return false;end if;
 if exists(select 1 from jsonb_array_elements(channel->'participantIds') item where jsonb_typeof(item)<>'string') then return false;end if;
 select count(distinct item) into distinct_members from jsonb_array_elements_text(channel->'participantIds') item;
 return distinct_members=count_members and channel->'participantIds' ? actor::text;
end;
$$;
revoke all on function public.communication_participant_allowed(jsonb,uuid) from public,anon,authenticated;
grant execute on function public.communication_participant_allowed(jsonb,uuid) to service_role;
create or replace function public.create_message_attachment(p_organization_id uuid,p_actor_id uuid,p_channel_ref text,p_reference text,p_payload jsonb,p_allow_restricted boolean)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare channel jsonb; saved public.operational_records;
begin
 perform 1 from public.organizations where id=p_organization_id for key share;
 if not found then raise exception 'Organisation unavailable';end if;
 perform 1 from public.organization_members where organization_id=p_organization_id and user_id=p_actor_id and not disabled for share;
 if not found then raise exception 'Active membership required';end if;
 select payload into channel from public.operational_records where organization_id=p_organization_id and record_type='channels' and reference=p_channel_ref for share;
 if not found then raise exception 'Channel unavailable';end if;
 if not public.communication_participant_allowed(channel,p_actor_id) then raise exception 'Channel unavailable';end if;
 if channel->>'kind'<>'direct' and (coalesce((channel->>'restricted')::boolean,false) or channel->>'kind'='announcement') and not p_allow_restricted then raise exception 'Channel unavailable';end if;
 if p_payload->>'id' is distinct from p_reference or p_payload->>'channel' is distinct from p_channel_ref
 or p_payload#>>'{file,path}' not like p_organization_id::text||'/messages/%'
 or coalesce(p_payload#>>'{file,sha256}','') !~ '^[a-f0-9]{64}$' then raise exception 'Invalid attachment';end if;
 insert into public.operational_records(organization_id,record_type,reference,payload,created_by)
 values(p_organization_id,'messages',p_reference,p_payload,p_actor_id) on conflict(organization_id,record_type,reference) do nothing;
 if found then
   insert into public.audit_events(organization_id,actor_id,action,record_type,record_id) values(p_organization_id,p_actor_id,'Message attachment uploaded','message',p_reference);
   return p_payload;
 end if;
 select * into saved from public.operational_records where organization_id=p_organization_id and record_type='messages' and reference=p_reference;
 if saved.created_by=p_actor_id and saved.payload->>'channel'=p_channel_ref and saved.payload#>>'{file,sha256}'=p_payload#>>'{file,sha256}' and saved.payload#>>'{file,name}'=p_payload#>>'{file,name}' then return saved.payload;end if;
 raise exception 'Message reference conflict';
end;
$$;

create or replace function public.mark_communication_read(p_organization_id uuid,p_user_id uuid,p_channel_reference text,p_through timestamptz,p_allow_restricted boolean)
returns timestamptz language plpgsql security invoker set search_path='' as $$
declare channel jsonb; result timestamptz;
begin
 perform 1 from public.organizations where id=p_organization_id for key share;
 if not found then raise exception 'Organisation unavailable';end if;
 perform 1 from public.organization_members where organization_id=p_organization_id and user_id=p_user_id and not disabled for share;
 if not found then raise exception 'Active membership required';end if;
 select payload into channel from public.operational_records where organization_id=p_organization_id and record_type='channels' and reference=p_channel_reference for share;
 if not found then raise exception 'Channel unavailable';end if;
 if not public.communication_participant_allowed(channel,p_user_id) then raise exception 'Channel unavailable';end if;
 if channel->>'kind'<>'direct' and coalesce((channel->>'restricted')::boolean,false) and not p_allow_restricted then raise exception 'Channel unavailable';end if;
 if p_through>clock_timestamp() or not exists(select 1 from public.operational_records where organization_id=p_organization_id and record_type='messages' and payload->>'channel'=p_channel_reference and created_at=p_through) then raise exception 'Invalid read position';end if;
 insert into public.communication_reads(organization_id,channel_reference,user_id,read_through) values(p_organization_id,p_channel_reference,p_user_id,p_through)
 on conflict(organization_id,channel_reference,user_id) do update set read_through=greatest(public.communication_reads.read_through,excluded.read_through)
 returning read_through into result;
 return result;
end;
$$;

create or replace function public.guard_message_channel_site() returns trigger language plpgsql security invoker set search_path='' as $$
declare channel jsonb; membership public.organization_members;
begin
 if new.record_type<>'messages' then return new;end if;
 perform 1 from public.organizations where id=new.organization_id for key share;
 if not found then raise exception 'Organisation unavailable';end if;
 select * into membership from public.organization_members where organization_id=new.organization_id and user_id=new.created_by and not disabled for share;
 if not found then raise exception 'Active membership required';end if;
 select payload into channel from public.operational_records where organization_id=new.organization_id and record_type='channels' and reference=new.payload->>'channel' for share;
 if not found then raise exception 'Channel unavailable';end if;
 if not public.communication_participant_allowed(channel,new.created_by) then raise exception 'Channel unavailable';end if;
 if channel ? 'siteId' and not exists(select 1 from public.sites s where s.organization_id=new.organization_id and s.id::text=channel->>'siteId' and s.active and (membership.role='admin' or cardinality(membership.site_ids)=0 or s.id=any(membership.site_ids))) then raise exception 'Site access required';end if;
 return new;
end;
$$;
