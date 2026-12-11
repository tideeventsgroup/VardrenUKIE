create table public.communication_reads (
 organization_id uuid not null references public.organizations(id),
 channel_reference text not null,
 user_id uuid not null references public.app_users(id),
 read_through timestamptz not null,
 primary key(organization_id,channel_reference,user_id)
);
alter table public.communication_reads enable row level security;
revoke all on public.communication_reads from public,anon,authenticated;
grant select,insert,update on public.communication_reads to service_role;

create function public.mark_communication_read(p_organization_id uuid,p_user_id uuid,p_channel_reference text,p_through timestamptz,p_allow_restricted boolean)
returns timestamptz language plpgsql security invoker set search_path='' as $$
declare channel jsonb; result timestamptz;
begin
 perform 1 from public.organization_members where organization_id=p_organization_id and user_id=p_user_id and not disabled for share;
 if not found then raise exception 'Active membership required';end if;
 select payload into channel from public.operational_records where organization_id=p_organization_id and record_type='channels' and reference=p_channel_reference for share;
 if not found then raise exception 'Channel unavailable';end if;
 if channel->>'kind'='direct' then
   if jsonb_typeof(channel->'participantIds') is distinct from 'array' then raise exception 'Channel unavailable';end if;
   if jsonb_array_length(channel->'participantIds')<>2 or not (channel->'participantIds' ? p_user_id::text) or channel->'participantIds'->>0=channel->'participantIds'->>1 then raise exception 'Channel unavailable';end if;
 elsif coalesce((channel->>'restricted')::boolean,false) and not p_allow_restricted then raise exception 'Channel unavailable';end if;
 if p_through>clock_timestamp() or not exists(select 1 from public.operational_records where organization_id=p_organization_id and record_type='messages' and payload->>'channel'=p_channel_reference and created_at=p_through) then raise exception 'Invalid read position';end if;
 insert into public.communication_reads(organization_id,channel_reference,user_id,read_through) values(p_organization_id,p_channel_reference,p_user_id,p_through)
 on conflict(organization_id,channel_reference,user_id) do update set read_through=greatest(public.communication_reads.read_through,excluded.read_through)
 returning read_through into result;
 return result;
end;
$$;
revoke all on function public.mark_communication_read(uuid,uuid,text,timestamptz,boolean) from public,anon,authenticated;
grant execute on function public.mark_communication_read(uuid,uuid,text,timestamptz,boolean) to service_role;
