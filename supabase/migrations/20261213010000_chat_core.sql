-- Opero messaging rebuild, phase 1: the new chat tables, the posting function and a safe copy of existing messages.
-- Additive only. The old `channels` / `messages` records are untouched and stay live until cut-over.
-- Every table is organisation-scoped, has RLS on, and is used only through the service role.

create table public.chat_clients (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.organizations(id),
 name text not null check (length(name) between 1 and 160),
 site_ids uuid[] not null default '{}',
 token_hash text unique,
 expires_at timestamptz,
 revoked_at timestamptz,
 created_by uuid references public.app_users(id),
 created_at timestamptz not null default now(),
 unique (id, organization_id)
);

create table public.chat_channels (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.organizations(id),
 kind text not null check (kind in ('direct','group','site','regional','announcement','incident','client')),
 access text not null check (access in ('members','organisation','site')),
 posting text not null default 'all' check (posting in ('all','supervisors')),
 name text not null check (length(name) between 1 and 160),
 site_id uuid references public.sites(id),
 incident_ref text,
 restricted boolean not null default false,
 created_by uuid references public.app_users(id),
 created_at timestamptz not null default now(),
 archived_at timestamptz,
 legal_hold boolean not null default false,
 last_seq bigint not null default 0,
 legacy_ref text,
 unique (id, organization_id),
 unique (organization_id, legacy_ref),
 check (access <> 'site' or site_id is not null)
);
create index chat_channels_org_idx on public.chat_channels (organization_id) where archived_at is null;

create table public.chat_members (
 channel_id uuid not null references public.chat_channels(id),
 member_kind text not null check (member_kind in ('staff','client')),
 user_id uuid references public.app_users(id),
 client_id uuid references public.chat_clients(id),
 role text not null default 'member' check (role in ('member','admin','read_only')),
 notify text not null default 'all' check (notify in ('all','mentions','urgent','none')),
 joined_at timestamptz not null default now(),
 left_at timestamptz,
 check ((member_kind = 'staff' and user_id is not null and client_id is null) or (member_kind = 'client' and client_id is not null and user_id is null))
);
create unique index chat_members_user_uq on public.chat_members (channel_id, user_id) where user_id is not null;
create unique index chat_members_client_uq on public.chat_members (channel_id, client_id) where client_id is not null;
create index chat_members_user_idx on public.chat_members (user_id) where left_at is null;

create table public.chat_messages (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null,
 channel_id uuid not null,
 seq bigint not null check (seq > 0),
 sender_kind text not null check (sender_kind in ('staff','client','system')),
 sender_user_id uuid references public.app_users(id),
 sender_client_id uuid references public.chat_clients(id),
 sender_label text,
 kind text not null default 'message' check (kind in ('message','broadcast','alert','status','system','client')),
 priority text not null default 'normal' check (priority in ('normal','urgent','critical')),
 body text not null check (length(body) between 1 and 8000),
 reply_to uuid references public.chat_messages(id),
 mentions uuid[] not null default '{}',
 file jsonb,
 visibility text not null default 'internal' check (visibility in ('internal','shared')),
 ack_required boolean not null default false,
 ack_due_at timestamptz,
 legacy_ack jsonb,
 client_msg_id uuid,
 created_at timestamptz not null default now(),
 edited_at timestamptz,
 edit_count integer not null default 0,
 withdrawn_at timestamptz,
 integrity text not null,
 legacy_ref text,
 foreign key (channel_id, organization_id) references public.chat_channels(id, organization_id),
 unique (channel_id, seq),
 unique (organization_id, legacy_ref),
 check ((sender_kind = 'staff' and sender_user_id is not null) or sender_kind <> 'staff'),
 check (sender_kind <> 'client' or visibility = 'shared')
);
create unique index chat_messages_user_idem on public.chat_messages (sender_user_id, client_msg_id) where client_msg_id is not null and sender_user_id is not null;
create unique index chat_messages_client_idem on public.chat_messages (sender_client_id, client_msg_id) where client_msg_id is not null and sender_client_id is not null;
create index chat_messages_channel_seq_idx on public.chat_messages (channel_id, seq desc);
create index chat_messages_ack_idx on public.chat_messages (organization_id, created_at) where ack_required;

create table public.chat_message_revisions (
 id uuid primary key default gen_random_uuid(),
 message_id uuid not null references public.chat_messages(id),
 revision integer not null,
 change text not null check (change in ('edit','withdraw')),
 body text,
 changed_by uuid references public.app_users(id),
 changed_at timestamptz not null default now(),
 legacy_ref text,
 unique (message_id, revision),
 unique (message_id, legacy_ref)
);

create table public.chat_reactions (
 message_id uuid not null references public.chat_messages(id),
 user_id uuid not null references public.app_users(id),
 emoji text not null check (length(emoji) between 1 and 16),
 created_at timestamptz not null default now(),
 removed_at timestamptz,
 primary key (message_id, user_id, emoji)
);

create table public.chat_pins (
 channel_id uuid not null references public.chat_channels(id),
 message_id uuid not null references public.chat_messages(id),
 pinned_by uuid references public.app_users(id),
 pinned_at timestamptz not null default now(),
 unpinned_at timestamptz,
 primary key (channel_id, message_id)
);

create table public.chat_acks (
 message_id uuid not null references public.chat_messages(id),
 member_kind text not null check (member_kind in ('staff','client')),
 user_id uuid references public.app_users(id),
 client_id uuid references public.chat_clients(id),
 acknowledged_at timestamptz not null default now(),
 check ((member_kind = 'staff' and user_id is not null and client_id is null) or (member_kind = 'client' and client_id is not null and user_id is null))
);
create unique index chat_acks_user_uq on public.chat_acks (message_id, user_id) where user_id is not null;
create unique index chat_acks_client_uq on public.chat_acks (message_id, client_id) where client_id is not null;

create table public.chat_reads (
 channel_id uuid not null references public.chat_channels(id),
 member_kind text not null check (member_kind in ('staff','client')),
 user_id uuid references public.app_users(id),
 client_id uuid references public.chat_clients(id),
 read_seq bigint not null default 0,
 updated_at timestamptz not null default now(),
 check ((member_kind = 'staff' and user_id is not null and client_id is null) or (member_kind = 'client' and client_id is not null and user_id is null))
);
create unique index chat_reads_user_uq on public.chat_reads (channel_id, user_id) where user_id is not null;
create unique index chat_reads_client_uq on public.chat_reads (channel_id, client_id) where client_id is not null;

-- Messages are evidence: no edits to what was sent, no deletes except an explicit retention purge.
create function public.chat_guard() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op = 'DELETE' then
  if coalesce(current_setting('opero.chat_purge', true), '') <> 'on' then raise exception 'Messages are kept for the record.'; end if;
  return old;
 end if;
 if tg_table_name = 'chat_messages' then
  if (to_jsonb(new) - 'edited_at' - 'edit_count' - 'withdrawn_at' - 'visibility') is distinct from (to_jsonb(old) - 'edited_at' - 'edit_count' - 'withdrawn_at' - 'visibility') then
   raise exception 'Sent messages are fixed.';
  end if;
  return new;
 end if;
 raise exception 'This record cannot be changed.';
end;
$$;
create trigger chat_messages_guard before update or delete on public.chat_messages for each row execute function public.chat_guard();
create trigger chat_revisions_guard before update or delete on public.chat_message_revisions for each row execute function public.chat_guard();
create trigger chat_acks_guard before update or delete on public.chat_acks for each row execute function public.chat_guard();

create function public.chat_message_hash(p_prev text, p_id uuid, p_seq bigint, p_sender text, p_body text, p_created timestamptz)
returns text language sql stable set search_path='' as $$
 select encode(sha256(convert_to(coalesce(p_prev, '') || '|' || p_id::text || '|' || p_seq::text || '|' || coalesce(p_sender, '') || '|' || p_body || '|' || to_char(p_created at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US'), 'UTF8')), 'hex');
$$;

-- The only way a message gets in. Locks the channel so numbers are gapless, and a retry with the same client_msg_id returns the original.
create function public.chat_post(
 p_organization_id uuid, p_channel_id uuid, p_sender_kind text, p_user_id uuid, p_client_id uuid, p_body text,
 p_kind text, p_priority text, p_reply_to uuid, p_mentions uuid[], p_file jsonb, p_visibility text,
 p_client_msg_id uuid, p_ack_required boolean, p_ack_due_at timestamptz, p_may_post_restricted boolean)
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
  if ch.access = 'members' then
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
 insert into public.chat_messages(id, organization_id, channel_id, seq, sender_kind, sender_user_id, sender_client_id, kind, priority, body, reply_to, mentions, file, visibility, ack_required, ack_due_at, client_msg_id, created_at, integrity)
 values (v_id, p_organization_id, ch.id, v_seq, p_sender_kind, p_user_id, p_client_id, coalesce(p_kind, 'message'), coalesce(p_priority, 'normal'), p_body, p_reply_to, coalesce(p_mentions, '{}'), p_file, v_vis, coalesce(p_ack_required, false), p_ack_due_at, p_client_msg_id, v_now, v_hash);
 update public.chat_channels set last_seq = v_seq where id = ch.id;
 return jsonb_build_object('id', v_id, 'seq', v_seq, 'created_at', v_now, 'duplicate', false);
end;
$$;

-- Copies the old channel and message records into the new tables. Safe to run again before cut-over: anything already copied is skipped.
create function public.chat_import_legacy(p_organization_id uuid) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare
 uuid_re constant text := '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
 rec record; v_seq bigint; v_prev text; v_id uuid; v_user uuid; v_body text; v_kind text; v_prio text; v_rev integer; v_orphans integer; v_channels integer; v_messages integer := 0; v_events integer := 0;
begin
 perform 1 from public.organizations where id = p_organization_id for key share;
 if not found then raise exception 'Organisation unavailable'; end if;

 insert into public.chat_channels(organization_id, kind, access, posting, name, site_id, incident_ref, restricted, created_by, created_at, legacy_ref)
 select r.organization_id,
  case when r.payload->>'kind' = 'direct' then 'direct'
       when r.payload->>'kind' = 'group' and jsonb_typeof(r.payload->'participantIds') = 'array' then 'group'
       when nullif(r.payload->>'incident', '') is not null then 'incident'
       when r.payload->>'kind' in ('group','site','regional','announcement') then r.payload->>'kind'
       else 'group' end,
  case when r.payload->>'kind' = 'direct' or (r.payload->>'kind' = 'group' and jsonb_typeof(r.payload->'participantIds') = 'array') then 'members'
       when s.id is not null then 'site' else 'organisation' end,
  case when r.payload->>'kind' = 'announcement' then 'supervisors' else 'all' end,
  left(coalesce(nullif(r.payload->>'name', ''), 'Channel'), 160), s.id, nullif(r.payload->>'incident', ''),
  coalesce((r.payload->>'restricted')::boolean, false), (select u.id from public.app_users u where u.id = r.created_by), r.created_at, r.reference
 from public.operational_records r
 left join public.sites s on s.organization_id = r.organization_id and (r.payload->>'siteId') ~ uuid_re and s.id::text = r.payload->>'siteId'
 where r.organization_id = p_organization_id and r.record_type = 'channels'
 on conflict (organization_id, legacy_ref) do nothing;
 get diagnostics v_channels = row_count;

 insert into public.chat_members(channel_id, member_kind, user_id, joined_at)
 select distinct c.id, 'staff', pid::uuid, c.created_at
 from public.chat_channels c
 join public.operational_records r on r.organization_id = c.organization_id and r.record_type = 'channels' and r.reference = c.legacy_ref
 cross join lateral jsonb_array_elements_text(case when jsonb_typeof(r.payload->'participantIds') = 'array' then r.payload->'participantIds' else '[]'::jsonb end) pid
 where c.organization_id = p_organization_id and c.access = 'members' and pid ~ uuid_re and exists (select 1 from public.app_users u where u.id = pid::uuid)
 on conflict do nothing;

 select count(*) into v_orphans from public.operational_records r
 where r.organization_id = p_organization_id and r.record_type = 'messages'
  and not exists (select 1 from public.chat_channels c where c.organization_id = r.organization_id and c.legacy_ref = r.payload->>'channel');
 if v_orphans > 0 then raise exception 'Legacy messages without a channel need mapping first (%)', v_orphans; end if;

 for rec in
  select r.reference, r.created_at, r.created_by, r.payload p, c.id cid
  from public.operational_records r
  join public.chat_channels c on c.organization_id = r.organization_id and c.legacy_ref = r.payload->>'channel'
  where r.organization_id = p_organization_id and r.record_type = 'messages'
   and coalesce(r.payload->>'kind', 'message') in ('message','broadcast','alert','status','client')
   and not exists (select 1 from public.chat_messages m where m.organization_id = r.organization_id and m.legacy_ref = r.reference)
  order by r.created_at, r.reference
 loop
  select last_seq into v_seq from public.chat_channels where id = rec.cid for update;
  v_seq := v_seq + 1;
  select integrity into v_prev from public.chat_messages where channel_id = rec.cid and seq = v_seq - 1;
  v_id := gen_random_uuid();
  v_kind := coalesce(rec.p->>'kind', 'message');
  v_prio := case when rec.p->>'priority' in ('normal','urgent','critical') then rec.p->>'priority' else 'normal' end;
  v_body := left(coalesce(nullif(btrim(rec.p->>'text'), ''), '(no text)'), 8000);
  v_user := case when v_kind = 'client' then null when (rec.p->>'fromId') ~ uuid_re then (rec.p->>'fromId')::uuid else rec.created_by end;
  if v_user is not null and not exists (select 1 from public.app_users u where u.id = v_user) then v_user := null; end if;
  insert into public.chat_messages(id, organization_id, channel_id, seq, sender_kind, sender_user_id, sender_label, kind, priority, body, mentions, file, visibility, ack_required, legacy_ack, created_at, integrity, legacy_ref)
  values (v_id, p_organization_id, rec.cid, v_seq,
   case when v_kind = 'client' then 'client' when v_user is null then 'system' else 'staff' end, v_user, rec.p->>'from',
   v_kind, v_prio, v_body,
   coalesce((select array_agg(m::uuid) from jsonb_array_elements_text(case when jsonb_typeof(rec.p->'mentionIds') = 'array' then rec.p->'mentionIds' else '[]'::jsonb end) m where m ~ uuid_re and exists (select 1 from public.app_users u where u.id = m::uuid)), '{}'),
   case when jsonb_typeof(rec.p->'file') = 'object' then rec.p->'file' end,
   case when v_kind = 'client' then 'shared' else 'internal' end,
   coalesce((rec.p->'ack'->>'required')::boolean, false), case when jsonb_typeof(rec.p->'ack') = 'object' then rec.p->'ack' end,
   rec.created_at, public.chat_message_hash(v_prev, v_id, v_seq, coalesce(v_user::text, rec.p->>'from'), v_body, rec.created_at), rec.reference);
  update public.chat_channels set last_seq = v_seq where id = rec.cid;
  v_messages := v_messages + 1;
 end loop;

 -- Reactions, edits, withdrawals, pins and shares were stored as follow-up records. Apply them in order to the copied messages.
 for rec in
  select r.reference, r.created_at, r.created_by, r.payload p
  from public.operational_records r
  where r.organization_id = p_organization_id and r.record_type = 'messages' and r.payload->>'kind' in ('reaction','edit','withdraw','pin','share')
  order by r.created_at, r.reference
 loop
  declare tgt public.chat_messages; actor uuid;
  begin
   select * into tgt from public.chat_messages where organization_id = p_organization_id and legacy_ref = rec.p->>'targetId';
   actor := case when (rec.p->>'fromId') ~ uuid_re then (rec.p->>'fromId')::uuid else rec.created_by end;
   if not found or actor is null or not exists (select 1 from public.app_users u where u.id = actor) then continue; end if;
   if rec.p->>'kind' = 'reaction' and length(coalesce(rec.p->>'emoji', '')) between 1 and 16 then
    insert into public.chat_reactions(message_id, user_id, emoji, created_at, removed_at)
    values (tgt.id, actor, rec.p->>'emoji', rec.created_at, case when rec.p->>'op' = 'remove' then rec.created_at end)
    on conflict (message_id, user_id, emoji) do update set removed_at = case when rec.p->>'op' = 'remove' then rec.created_at end, created_at = case when rec.p->>'op' = 'remove' then public.chat_reactions.created_at else rec.created_at end;
   elsif rec.p->>'kind' = 'edit' and tgt.sender_user_id = actor and tgt.withdrawn_at is null and tgt.file is null and tgt.kind = 'message' and length(coalesce(btrim(rec.p->>'text'), '')) between 1 and 8000 then
    select coalesce(max(revision), 0) + 1 into v_rev from public.chat_message_revisions where message_id = tgt.id;
    insert into public.chat_message_revisions(message_id, revision, change, body, changed_by, changed_at, legacy_ref) values (tgt.id, v_rev, 'edit', rec.p->>'text', actor, rec.created_at, rec.reference) on conflict do nothing;
    if found then update public.chat_messages set edited_at = rec.created_at, edit_count = edit_count + 1 where id = tgt.id; end if;
   elsif rec.p->>'kind' = 'withdraw' and tgt.sender_user_id = actor and not tgt.ack_required and tgt.kind <> 'alert' and tgt.withdrawn_at is null then
    select coalesce(max(revision), 0) + 1 into v_rev from public.chat_message_revisions where message_id = tgt.id;
    insert into public.chat_message_revisions(message_id, revision, change, body, changed_by, changed_at, legacy_ref) values (tgt.id, v_rev, 'withdraw', null, actor, rec.created_at, rec.reference) on conflict do nothing;
    if found then update public.chat_messages set withdrawn_at = rec.created_at where id = tgt.id; end if;
   elsif rec.p->>'kind' = 'pin' then
    insert into public.chat_pins(channel_id, message_id, pinned_by, pinned_at, unpinned_at) values (tgt.channel_id, tgt.id, actor, rec.created_at, case when rec.p->>'op' = 'remove' then rec.created_at end)
    on conflict (channel_id, message_id) do update set unpinned_at = case when rec.p->>'op' = 'remove' then rec.created_at end, pinned_at = case when rec.p->>'op' = 'remove' then public.chat_pins.pinned_at else rec.created_at end, pinned_by = actor;
   elsif rec.p->>'kind' = 'share' then
    update public.chat_messages set visibility = case when rec.p->>'op' = 'remove' then 'internal' else 'shared' end where id = tgt.id and sender_kind <> 'client';
   end if;
   v_events := v_events + 1;
  end;
 end loop;

 insert into public.chat_reads(channel_id, member_kind, user_id, read_seq)
 select c.id, 'staff', cr.user_id, coalesce((select max(m.seq) from public.chat_messages m where m.channel_id = c.id and m.created_at <= cr.read_through), 0)
 from public.communication_reads cr
 join public.chat_channels c on c.organization_id = cr.organization_id and c.legacy_ref = cr.channel_reference
 where cr.organization_id = p_organization_id and exists (select 1 from public.app_users u where u.id = cr.user_id)
 on conflict (channel_id, user_id) where user_id is not null do update set read_seq = greatest(public.chat_reads.read_seq, excluded.read_seq), updated_at = now();

 return jsonb_build_object('channels', v_channels, 'messages', v_messages, 'events', v_events);
end;
$$;

do $$ declare o uuid; begin for o in select id from public.organizations loop perform public.chat_import_legacy(o); end loop; end $$;

do $$ declare t text; begin
 foreach t in array array['chat_clients','chat_channels','chat_members','chat_messages','chat_message_revisions','chat_reactions','chat_pins','chat_acks','chat_reads'] loop
  execute format('alter table public.%I enable row level security', t);
  execute format('revoke all on public.%I from public, anon, authenticated', t);
  execute format('grant select, insert, update, delete on public.%I to service_role', t);
 end loop;
end $$;
revoke all on function public.chat_guard() from public, anon, authenticated;
revoke all on function public.chat_message_hash(text, uuid, bigint, text, text, timestamptz) from public, anon, authenticated;
revoke all on function public.chat_post(uuid, uuid, text, uuid, uuid, text, text, text, uuid, uuid[], jsonb, text, uuid, boolean, timestamptz, boolean) from public, anon, authenticated;
revoke all on function public.chat_import_legacy(uuid) from public, anon, authenticated;
grant execute on function public.chat_message_hash(text, uuid, bigint, text, text, timestamptz) to service_role;
grant execute on function public.chat_post(uuid, uuid, text, uuid, uuid, text, text, text, uuid, uuid[], jsonb, text, uuid, boolean, timestamptz, boolean) to service_role;
grant execute on function public.chat_import_legacy(uuid) to service_role;
