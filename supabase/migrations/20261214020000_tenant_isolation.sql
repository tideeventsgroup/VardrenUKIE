-- Tenant isolation, enforced by the database as well as the application.
-- Rule: a row can only ever point at rows of its own organisation, and a person can only be recorded against an organisation they belong to.
-- Existing data was checked first and has no cross-organisation references, so every constraint below is added as validated.

-- 1. Keys the composite foreign keys point at.
create unique index if not exists operational_records_org_id on public.operational_records (organization_id, id);
create unique index if not exists chat_clients_org_id on public.chat_clients (organization_id, id);
create unique index if not exists chat_channels_org_id on public.chat_channels (organization_id, id);
create unique index if not exists chat_messages_org_id on public.chat_messages (organization_id, id);
create unique index if not exists chat_messages_org_channel_id on public.chat_messages (organization_id, channel_id, id);

-- 2. Organisation column on the chat tables that only knew their channel or message.
alter table public.chat_members add column if not exists organization_id uuid;
alter table public.chat_reads add column if not exists organization_id uuid;
alter table public.chat_pins add column if not exists organization_id uuid;
alter table public.chat_reactions add column if not exists organization_id uuid;
alter table public.chat_message_revisions add column if not exists organization_id uuid;

alter table public.chat_members disable trigger user;
alter table public.chat_reads disable trigger user;
alter table public.chat_pins disable trigger user;
alter table public.chat_reactions disable trigger user;
alter table public.chat_message_revisions disable trigger user;
update public.chat_members t set organization_id = c.organization_id from public.chat_channels c where c.id = t.channel_id and t.organization_id is null;
update public.chat_reads t set organization_id = c.organization_id from public.chat_channels c where c.id = t.channel_id and t.organization_id is null;
update public.chat_pins t set organization_id = c.organization_id from public.chat_channels c where c.id = t.channel_id and t.organization_id is null;
update public.chat_reactions t set organization_id = m.organization_id from public.chat_messages m where m.id = t.message_id and t.organization_id is null;
update public.chat_message_revisions t set organization_id = m.organization_id from public.chat_messages m where m.id = t.message_id and t.organization_id is null;
alter table public.chat_members enable trigger user;
alter table public.chat_reads enable trigger user;
alter table public.chat_pins enable trigger user;
alter table public.chat_reactions enable trigger user;
alter table public.chat_message_revisions enable trigger user;

alter table public.chat_members alter column organization_id set not null;
alter table public.chat_reads alter column organization_id set not null;
alter table public.chat_pins alter column organization_id set not null;
alter table public.chat_reactions alter column organization_id set not null;
alter table public.chat_message_revisions alter column organization_id set not null;

-- Fill the organisation from the parent when a caller leaves it out, and refuse a value that disagrees with the parent.
create function public.tenant_chat_child_org() returns trigger language plpgsql set search_path = '' as $$
declare parent uuid;
begin
 if tg_table_name in ('chat_members','chat_reads','chat_pins') then
  select organization_id into parent from public.chat_channels where id = new.channel_id;
 else
  select organization_id into parent from public.chat_messages where id = new.message_id;
 end if;
 if parent is null then raise exception 'Parent record not found'; end if;
 if new.organization_id is null then new.organization_id := parent;
 elsif new.organization_id <> parent then raise exception 'Cross-organisation reference refused'; end if;
 return new;
end;
$$;
create trigger tenant_chat_members_org before insert on public.chat_members for each row execute function public.tenant_chat_child_org();
create trigger tenant_chat_reads_org before insert on public.chat_reads for each row execute function public.tenant_chat_child_org();
create trigger tenant_chat_pins_org before insert on public.chat_pins for each row execute function public.tenant_chat_child_org();
create trigger tenant_chat_reactions_org before insert on public.chat_reactions for each row execute function public.tenant_chat_child_org();
create trigger tenant_chat_revisions_org before insert on public.chat_message_revisions for each row execute function public.tenant_chat_child_org();

-- 3. Composite foreign keys: parent and child must share the organisation.
alter table public.chat_members add constraint chat_members_org_channel_fk foreign key (organization_id, channel_id) references public.chat_channels (organization_id, id);
alter table public.chat_members add constraint chat_members_org_client_fk foreign key (organization_id, client_id) references public.chat_clients (organization_id, id);
alter table public.chat_reads add constraint chat_reads_org_channel_fk foreign key (organization_id, channel_id) references public.chat_channels (organization_id, id);
alter table public.chat_reads add constraint chat_reads_org_client_fk foreign key (organization_id, client_id) references public.chat_clients (organization_id, id);
alter table public.chat_pins add constraint chat_pins_org_channel_fk foreign key (organization_id, channel_id) references public.chat_channels (organization_id, id);
alter table public.chat_pins add constraint chat_pins_org_message_fk foreign key (organization_id, message_id) references public.chat_messages (organization_id, id);
alter table public.chat_reactions add constraint chat_reactions_org_message_fk foreign key (organization_id, message_id) references public.chat_messages (organization_id, id);
alter table public.chat_message_revisions add constraint chat_revisions_org_message_fk foreign key (organization_id, message_id) references public.chat_messages (organization_id, id);
alter table public.chat_channels add constraint chat_channels_org_site_fk foreign key (organization_id, site_id) references public.sites (organization_id, id);
alter table public.chat_messages add constraint chat_messages_org_reply_fk foreign key (organization_id, channel_id, reply_to) references public.chat_messages (organization_id, channel_id, id) on delete set null (reply_to);
alter table public.document_versions add constraint document_versions_org_document_fk foreign key (organization_id, document_id) references public.operational_records (organization_id, id);
alter table public.statement_approvals add constraint statement_approvals_org_submission_fk foreign key (organization_id, submission_id) references public.operational_records (organization_id, id);

-- 4. A person can only be recorded against an organisation they belong to (membership rows are kept when someone is disabled, so history stays valid).
create function public.tenant_person_in_org() returns trigger language plpgsql set search_path = '' as $$
declare col text; who uuid; old_who uuid; org uuid;
begin
 org := (to_jsonb(new) ->> 'organization_id')::uuid;
 foreach col in array tg_argv loop
  who := (to_jsonb(new) ->> col)::uuid;
  old_who := case when tg_op = 'UPDATE' then (to_jsonb(old) ->> col)::uuid else null end;
  if who is not null and who is distinct from old_who then
   perform 1 from public.organization_members where organization_id = org and user_id = who;
   if not found then raise exception 'Cross-organisation person reference refused (%)', col; end if;
  end if;
 end loop;
 return new;
end;
$$;
create trigger tenant_people_incidents before insert or update on public.incidents for each row execute function public.tenant_person_in_org('reported_by','assigned_to');
create trigger tenant_people_shifts before insert or update on public.shifts for each row execute function public.tenant_person_in_org('officer_id');
create trigger tenant_people_records before insert or update on public.operational_records for each row execute function public.tenant_person_in_org('created_by');
create trigger tenant_people_notebook before insert or update on public.notebook_entries for each row execute function public.tenant_person_in_org('recorded_by');
create trigger tenant_people_forms before insert or update on public.form_submissions for each row execute function public.tenant_person_in_org('submitted_by');
create trigger tenant_people_evidence before insert or update on public.evidence_items for each row execute function public.tenant_person_in_org('owner_id');
create trigger tenant_people_custody before insert or update on public.evidence_custody_events for each row execute function public.tenant_person_in_org('actor_id');
create trigger tenant_people_shares before insert or update on public.evidence_shares for each row execute function public.tenant_person_in_org('requested_by','approved_by');
create trigger tenant_people_alerts before insert or update on public.emergency_alerts for each row execute function public.tenant_person_in_org('officer_id','acknowledged_by');
create trigger tenant_people_channels before insert or update on public.chat_channels for each row execute function public.tenant_person_in_org('created_by');
create trigger tenant_people_clients before insert or update on public.chat_clients for each row execute function public.tenant_person_in_org('created_by');
create trigger tenant_people_messages before insert or update on public.chat_messages for each row execute function public.tenant_person_in_org('sender_user_id');
create trigger tenant_people_chat_members before insert or update on public.chat_members for each row execute function public.tenant_person_in_org('user_id');
create trigger tenant_people_chat_reads before insert or update on public.chat_reads for each row execute function public.tenant_person_in_org('user_id');
create trigger tenant_people_pins before insert or update on public.chat_pins for each row execute function public.tenant_person_in_org('pinned_by');
create trigger tenant_people_reactions before insert or update on public.chat_reactions for each row execute function public.tenant_person_in_org('user_id');
create trigger tenant_people_revisions before insert or update on public.chat_message_revisions for each row execute function public.tenant_person_in_org('changed_by');
create trigger tenant_people_settings before insert or update on public.organization_settings for each row execute function public.tenant_person_in_org('updated_by');
create trigger tenant_people_chat_settings before insert or update on public.chat_settings for each row execute function public.tenant_person_in_org('updated_by');
create trigger tenant_people_comm_reads before insert or update on public.communication_reads for each row execute function public.tenant_person_in_org('user_id');
create trigger tenant_people_push before insert or update on public.push_subscriptions for each row execute function public.tenant_person_in_org('user_id');

-- 5. Site lists on a membership may only name sites of that organisation.
create function public.tenant_member_sites() returns trigger language plpgsql set search_path = '' as $$
begin
 if new.site_ids is not null and cardinality(new.site_ids) > 0 and (tg_op = 'INSERT' or new.site_ids is distinct from old.site_ids) then
  if exists (select 1 from unnest(new.site_ids) s(id) where not exists (select 1 from public.sites x where x.id = s.id and x.organization_id = new.organization_id)) then
   raise exception 'A member can only be limited to sites of their own organisation';
  end if;
 end if;
 return new;
end;
$$;
create trigger tenant_member_sites before insert or update on public.organization_members for each row execute function public.tenant_member_sites();

-- 6. Nothing here is callable from the public API; only the server (service role) and the database itself run these.
revoke all on function public.tenant_chat_child_org(), public.tenant_person_in_org(), public.tenant_member_sites() from public, anon, authenticated;
revoke all on function public.is_org_member(uuid) from public, anon, authenticated;
revoke all on function public.preserve_operational_record_origin() from public, anon, authenticated;
