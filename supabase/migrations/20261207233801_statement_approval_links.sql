create table public.statement_approvals (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.organizations(id),
 submission_id uuid not null references public.operational_records(id),
 requested_by uuid not null references auth.users(id),
 token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
 snapshot jsonb not null,
 snapshot_hash text not null,
 status text not null default 'pending' check (status in ('pending','approved','rejected','revoked')),
 expires_at timestamptz not null,
 responded_at timestamptz,
 signer_name text,
 signature text,
 rejection_reason text,
 created_at timestamptz not null default now()
);
alter table public.statement_approvals enable row level security;
revoke all on public.statement_approvals from anon, authenticated;
grant select on public.statement_approvals to authenticated;
create policy statement_approvals_read on public.statement_approvals for select to authenticated using (
 private.session_verified() and public.is_org_member(organization_id) and
 (requested_by = (select auth.uid()) or private.has_org_role(organization_id,array['admin','supervisor']))
);
create index statement_approvals_submission_idx on public.statement_approvals(submission_id);

create function public.issue_statement_approval(
 p_organization_id uuid, p_reference text, p_actor uuid, p_token_hash text, p_expires_at timestamptz
) returns uuid language plpgsql security invoker set search_path = '' as $$
declare submission public.operational_records; request_id uuid; content jsonb;
begin
 select * into submission from public.operational_records where organization_id=p_organization_id
 and record_type='submissions' and reference=p_reference for update;
 if not found or submission.payload->>'templateId' <> 'witness-statement' or submission.payload->>'state' <> 'awaiting-approval' then
  raise exception 'No witness statement is awaiting approval at this reference';
 end if;
 if not exists (select 1 from public.organization_members m where m.organization_id=p_organization_id and m.user_id=p_actor
   and (submission.created_by=p_actor or m.role in ('admin','supervisor'))) then raise exception 'Not authorized to request approval'; end if;
 if p_expires_at <= now() or p_expires_at > now() + interval '7 days' then raise exception 'Invalid approval expiry'; end if;
 content := submission.payload->'values';
 if length(coalesce(content->>'text','')) < 40 then raise exception 'Statement content is missing'; end if;
 update public.statement_approvals set status='revoked' where submission_id=submission.id and status='pending';
 insert into public.statement_approvals(organization_id,submission_id,requested_by,token_hash,snapshot,snapshot_hash,expires_at)
 values(p_organization_id,submission.id,p_actor,p_token_hash,content,encode(extensions.digest(content::text,'sha256'),'hex'),p_expires_at)
 returning id into request_id;
 insert into public.audit_events(organization_id,actor_id,action,record_type,record_id)
 values(p_organization_id,p_actor,'Witness approval link issued','statement',p_reference);
 return request_id;
end $$;

create function public.complete_statement_approval(
 p_token_hash text, p_decision text, p_signer text, p_signature text default null, p_reason text default null
) returns text language plpgsql security invoker set search_path = '' as $$
declare approval public.statement_approvals; submission public.operational_records; new_state text;
begin
 select * into approval from public.statement_approvals where token_hash=p_token_hash for update;
 if not found or approval.status<>'pending' or approval.expires_at<=now() then raise exception 'This approval link is no longer available'; end if;
 if p_decision not in ('approve','reject') or length(trim(p_signer)) not between 2 and 160 then raise exception 'Invalid approval response'; end if;
 if p_decision='approve' and (p_signature is null or p_signature not like 'data:image/png;base64,%' or length(p_signature)>300000) then raise exception 'A signature is required'; end if;
 if p_decision='reject' and length(trim(coalesce(p_reason,'')))<10 then raise exception 'Explain why the statement needs correction'; end if;
 select * into submission from public.operational_records where id=approval.submission_id for update;
 if submission.payload->>'state'<>'awaiting-approval' or submission.payload->'values' is distinct from approval.snapshot then
  raise exception 'This statement changed after the link was issued. Request a new approval link';
 end if;
 new_state := case when p_decision='approve' then 'submitted' else 'returned' end;
 update public.statement_approvals set status=case when p_decision='approve' then 'approved' else 'rejected' end,
 responded_at=now(),signer_name=trim(p_signer),signature=p_signature,rejection_reason=p_reason where id=approval.id;
 update public.operational_records set payload=jsonb_set(jsonb_set(jsonb_set(payload,'{state}',to_jsonb(new_state)),
 '{note}',to_jsonb(case when p_decision='approve' then 'Witness approved and signed via secure link' else 'Witness requested correction: ' || p_reason end)),
 '{values}',approval.snapshot || jsonb_build_object('remoteResponse',jsonb_build_object(
 'decision',p_decision,'name',trim(p_signer),'signature',p_signature,'at',now(),'snapshotHash',approval.snapshot_hash)))
 where id=submission.id;
 insert into public.audit_events(organization_id,actor_id,action,record_type,record_id,reason)
 values(approval.organization_id,null,'Witness ' || p_decision || ' via approval link','statement',submission.reference,'Signer: ' || trim(p_signer));
 return new_state;
end $$;
revoke all on function public.issue_statement_approval(uuid,text,uuid,text,timestamptz),
 public.complete_statement_approval(text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.issue_statement_approval(uuid,text,uuid,text,timestamptz),
 public.complete_statement_approval(text,text,text,text,text) to service_role;

create function public.preserve_statement_content() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if current_user <> 'service_role' and old.record_type='submissions'
 and old.payload->>'templateId' in ('witness-statement','officer-statement')
 and old.payload->>'state' in ('submitted','awaiting-approval','handed-over') then
  if new.payload->'values' is distinct from old.payload->'values' then raise exception 'This statement is locked; create a continuation statement'; end if;
  if new.payload->>'state' is distinct from old.payload->>'state' then raise exception 'Statement approval state is managed by the approval workflow'; end if;
 end if;
 return new;
end $$;
revoke all on function public.preserve_statement_content() from public,anon,authenticated;
create trigger preserve_statement_content before update on public.operational_records
for each row execute function public.preserve_statement_content();
