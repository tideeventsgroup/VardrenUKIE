-- Phase 3/4/6 support: leads can post in client channels, retention, incident channel uniqueness.
alter table public.chat_messages drop constraint chat_messages_reply_to_fkey, add constraint chat_messages_reply_to_fkey foreign key (reply_to) references public.chat_messages(id) on delete set null;
create unique index chat_channels_incident_uq on public.chat_channels (organization_id, incident_ref) where kind = 'incident' and incident_ref is not null;

create or replace function public.chat_guard() returns trigger language plpgsql set search_path='' as $$
begin
 if coalesce(current_setting('opero.chat_purge', true), '') = 'on' then return case when tg_op = 'DELETE' then old else new end; end if;
 if tg_op = 'DELETE' then raise exception 'Messages are kept for the record.'; end if;
 if tg_table_name = 'chat_messages' then
  if (to_jsonb(new) - 'edited_at' - 'edit_count' - 'withdrawn_at' - 'visibility') is distinct from (to_jsonb(old) - 'edited_at' - 'edit_count' - 'withdrawn_at' - 'visibility') then
   raise exception 'Sent messages are fixed.';
  end if;
  return new;
 end if;
 raise exception 'This record cannot be changed.';
end;
$$;

create table public.chat_settings (
 organization_id uuid primary key references public.organizations(id),
 retention_days integer check (retention_days is null or retention_days between 30 and 3650),
 updated_by uuid references public.app_users(id),
 updated_at timestamptz not null default now()
);
alter table public.chat_settings enable row level security;
revoke all on public.chat_settings from public, anon, authenticated;
grant select, insert, update, delete on public.chat_settings to service_role;

create function public.chat_purge_expired(p_organization_id uuid) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare days integer; cutoff timestamptz; n integer := 0;
begin
 select retention_days into days from public.chat_settings where organization_id = p_organization_id;
 if days is null then return jsonb_build_object('purged', 0); end if;
 cutoff := now() - make_interval(days => days);
 perform set_config('opero.chat_purge', 'on', true);
 with doomed as (
  select m.id from public.chat_messages m join public.chat_channels c on c.id = m.channel_id
  where m.organization_id = p_organization_id and m.created_at < cutoff and not c.legal_hold and c.kind <> 'incident' and c.incident_ref is null),
 r1 as (delete from public.chat_reactions where message_id in (select id from doomed)),
 r2 as (delete from public.chat_message_revisions where message_id in (select id from doomed)),
 r3 as (delete from public.chat_pins where message_id in (select id from doomed)),
 r4 as (delete from public.chat_messages where id in (select id from doomed) returning 1)
 select count(*) into n from r4;
 return jsonb_build_object('purged', n);
end;
$$;
revoke all on function public.chat_guard() from public, anon, authenticated;
revoke all on function public.chat_purge_expired(uuid) from public, anon, authenticated;
grant execute on function public.chat_purge_expired(uuid) to service_role;

create or replace function public.chat_post(
 p_organization_id uuid, p_channel_id uuid, p_sender_kind text, p_user_id uuid, p_client_id uuid, p_body text,
 p_kind text, p_priority text, p_reply_to uuid, p_mentions uuid[], p_file jsonb, p_visibility text,
 p_client_msg_id uuid, p_may_post_restricted boolean)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare ch public.chat_channels; mem public.chat_members; prior public.chat_messages; prev text; v_seq bigint; v_id uuid := gen_random_uuid(); v_now timestamptz := clock_timestamp(); v_vis text; v_hash text; v_sender text;
begin
 if p_sender_kind not in ('staff','client') then raise exception 'Invalid sender'; end if;
 select * into ch from public.chat_channels where id = p_channel_id and organization_id = p_organization_id for update;
 if not found or ch.archived_at is not null then raise exception 'Channel unavailable'; end if;
 if p_sender_kind = 'staff' then
  if p_user_id is null or p_client_id is not null then raise exception 'Invalid sender'; end if;
  perform 1 from public.organization_members where organization_id = p_organization_id and user_id = p_user_id and not disabled for share;
  if not found then raise exception 'Active membership required'; end if;
  if ch.access = 'members' and not (ch.kind = 'client' and p_may_post_restricted) then
   select * into mem from public.chat_members where channel_id = ch.id and user_id = p_user_id and left_at is null;
   if not found or mem.role = 'read_only' then raise exception 'Channel unavailable'; end if;
  end if;
  if ch.access = 'site' and not p_may_post_restricted then
   perform 1 from public.organization_members where organization_id = p_organization_id and user_id = p_user_id and (site_ids is null or cardinality(site_ids) = 0 or ch.site_id = any(site_ids));
   if not found then raise exception 'Channel unavailable'; end if;
  end if;
  if (ch.restricted or ch.posting = 'supervisors') and not p_may_post_restricted then raise exception 'Channel unavailable'; end if;
  v_vis := case when p_visibility = 'shared' then 'shared' else 'internal' end;
  v_sender := p_user_id::text;
 else
  if p_client_id is null or p_user_id is not null then raise exception 'Invalid sender'; end if;
  select * into mem from public.chat_members where channel_id = ch.id and client_id = p_client_id and left_at is null;
  if not found or mem.role = 'read_only' then raise exception 'Channel unavailable'; end if;
  perform 1 from public.chat_clients where id = p_client_id and organization_id = p_organization_id and revoked_at is null and (expires_at is null or expires_at > now());
  if not found then raise exception 'Channel unavailable'; end if;
  v_vis := 'shared';
  v_sender := p_client_id::text;
 end if;
 if p_client_msg_id is not null then
  select * into prior from public.chat_messages where channel_id = ch.id and client_msg_id = p_client_msg_id and ((p_user_id is not null and sender_user_id = p_user_id) or (p_client_id is not null and sender_client_id = p_client_id));
  if found then return jsonb_build_object('id', prior.id, 'seq', prior.seq, 'created_at', prior.created_at, 'duplicate', true); end if;
 end if;
 if p_reply_to is not null then
  perform 1 from public.chat_messages where id = p_reply_to and channel_id = ch.id;
  if not found then raise exception 'Reply target unavailable'; end if;
 end if;
 v_seq := ch.last_seq + 1;
 select integrity into prev from public.chat_messages where channel_id = ch.id and seq = ch.last_seq;
 v_hash := public.chat_message_hash(prev, v_id, v_seq, v_sender, p_body, v_now);
 insert into public.chat_messages(id, organization_id, channel_id, seq, sender_kind, sender_user_id, sender_client_id, kind, priority, body, reply_to, mentions, file, visibility, client_msg_id, created_at, integrity)
 values (v_id, p_organization_id, ch.id, v_seq, p_sender_kind, p_user_id, p_client_id, coalesce(p_kind, 'message'), coalesce(p_priority, 'normal'), p_body, p_reply_to, coalesce(p_mentions, '{}'), p_file, v_vis, p_client_msg_id, v_now, v_hash);
 update public.chat_channels set last_seq = v_seq where id = ch.id;
 return jsonb_build_object('id', v_id, 'seq', v_seq, 'created_at', v_now, 'duplicate', false);
end;
$$;
revoke all on function public.chat_post(uuid, uuid, text, uuid, uuid, text, text, text, uuid, uuid[], jsonb, text, uuid, boolean) from public, anon, authenticated;
grant execute on function public.chat_post(uuid, uuid, text, uuid, uuid, text, text, text, uuid, uuid[], jsonb, text, uuid, boolean) to service_role;
