create function public.guard_message_channel_site() returns trigger language plpgsql security invoker set search_path='' as $$
declare channel jsonb; membership public.organization_members;
begin
 if new.record_type<>'messages' then return new;end if;
 select * into membership from public.organization_members where organization_id=new.organization_id and user_id=new.created_by and not disabled for share;
 if not found then raise exception 'Active membership required';end if;
 select payload into channel from public.operational_records where organization_id=new.organization_id and record_type='channels' and reference=new.payload->>'channel' for share;
 if not found then raise exception 'Channel unavailable';end if;
 if channel->>'kind'='direct' then
   if jsonb_typeof(channel->'participantIds') is distinct from 'array' then raise exception 'Channel unavailable';end if;
   if jsonb_array_length(channel->'participantIds')<>2 or not (channel->'participantIds' ? new.created_by::text) or channel->'participantIds'->>0=channel->'participantIds'->>1 then raise exception 'Channel unavailable';end if;
 end if;
 if channel ? 'siteId' and not exists(select 1 from public.sites s where s.organization_id=new.organization_id and s.id::text=channel->>'siteId' and s.active and (membership.role='admin' or cardinality(membership.site_ids)=0 or s.id=any(membership.site_ids))) then raise exception 'Site access required';end if;
 return new;
end;
$$;
revoke all on function public.guard_message_channel_site() from public,anon,authenticated;
create trigger guard_message_channel_site before insert on public.operational_records for each row execute function public.guard_message_channel_site();
