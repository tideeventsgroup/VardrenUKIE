create function public.create_message_attachment(p_organization_id uuid,p_actor_id uuid,p_channel_ref text,p_reference text,p_payload jsonb,p_allow_restricted boolean)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare channel jsonb; saved public.operational_records;
begin
 perform 1 from public.organization_members where organization_id=p_organization_id and user_id=p_actor_id and not disabled for share;
 if not found then raise exception 'Active membership required';end if;
 select payload into channel from public.operational_records where organization_id=p_organization_id and record_type='channels' and reference=p_channel_ref for share;
 if not found then raise exception 'Channel unavailable';end if;
 if channel->>'kind'='direct' then
   if jsonb_typeof(channel->'participantIds') is distinct from 'array' then raise exception 'Channel unavailable';end if;
   if jsonb_array_length(channel->'participantIds')<>2 or not (channel->'participantIds' ? p_actor_id::text) or channel->'participantIds'->>0=channel->'participantIds'->>1 then raise exception 'Channel unavailable';end if;
 elsif (coalesce((channel->>'restricted')::boolean,false) or channel->>'kind'='announcement') and not p_allow_restricted then
   raise exception 'Channel unavailable';
 end if;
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
revoke all on function public.create_message_attachment(uuid,uuid,text,text,jsonb,boolean) from public,anon,authenticated;
grant execute on function public.create_message_attachment(uuid,uuid,text,text,jsonb,boolean) to service_role;
