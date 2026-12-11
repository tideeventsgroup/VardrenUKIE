create table public.organization_settings(
 organization_id uuid primary key references public.organizations(id) on delete cascade,
 settings jsonb not null default '{}', revision integer not null default 1,
 updated_by uuid not null references public.app_users(id),updated_at timestamptz not null default now()
);
alter table public.organization_settings enable row level security;
revoke all on public.organization_settings from public,anon,authenticated;
grant all on public.organization_settings to service_role;
alter table public.organization_members add column role_id text, add column disabled boolean not null default false, add column site_ids uuid[] not null default '{}';
alter table public.profiles add column qualifications text[] not null default '{}';
alter table public.sites add column environment text not null default 'retail',add column zones text[] not null default array['General'],add column jurisdiction text not null default 'scotland',add column client text not null default '';
create table public.organization_invites(
 id uuid primary key default gen_random_uuid(),organization_id uuid not null references public.organizations(id) on delete cascade,
 email text not null,role_id text not null,site_ids uuid[] not null default '{}',
 token_hash text not null unique,requested_by uuid not null references public.app_users(id),
 expires_at timestamptz not null,accepted_by uuid references public.app_users(id),accepted_at timestamptz,revoked_at timestamptz,
 created_at timestamptz not null default now()
);
alter table public.organization_invites enable row level security;
revoke all on public.organization_invites from public,anon,authenticated;
grant all on public.organization_invites to service_role;
create index organization_invites_org_idx on public.organization_invites(organization_id,created_at desc);

create function public.update_organization_member(
 p_organization_id uuid,p_actor uuid,p_user_id uuid,p_role text,p_role_id text,p_disabled boolean,p_site_ids uuid[],p_qualifications text[]
) returns void language plpgsql security invoker set search_path='' as $$
begin
 perform 1 from public.organizations where id=p_organization_id for update;
 if not exists(select 1 from public.organization_members where organization_id=p_organization_id and user_id=p_actor and role='admin' and not disabled) then raise exception 'Organization administrator required';end if;
 if not exists(select 1 from public.organization_members where organization_id=p_organization_id and user_id=p_user_id) then raise exception 'Member not found';end if;
 if (p_disabled or p_role<>'admin') and exists(select 1 from public.organization_members where organization_id=p_organization_id and user_id=p_user_id and role='admin' and not disabled)
 and (select count(*) from public.organization_members where organization_id=p_organization_id and role='admin' and not disabled)<=1 then raise exception 'Keep at least one active administrator';end if;
 if exists(select 1 from unnest(p_site_ids) s where not exists(select 1 from public.sites where id=s and organization_id=p_organization_id)) then raise exception 'Invalid site assignment';end if;
 update public.organization_members set role=p_role,role_id=p_role_id,disabled=p_disabled,site_ids=p_site_ids where organization_id=p_organization_id and user_id=p_user_id;
 update public.profiles set qualifications=p_qualifications where id=p_user_id;
 insert into public.audit_events(organization_id,actor_id,action,record_type,record_id) values(p_organization_id,p_actor,'Membership updated','member',p_user_id::text);
end $$;

create function public.accept_organization_invite(p_token_hash text,p_user_id uuid,p_email text,p_role text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare invitation public.organization_invites;
begin
 select * into invitation from public.organization_invites where token_hash=p_token_hash for update;
 if not found or invitation.accepted_at is not null or invitation.revoked_at is not null or invitation.expires_at<=now()
 or lower(invitation.email)<>lower(p_email) then raise exception 'This invitation is unavailable for this account';end if;
 insert into public.organization_members(organization_id,user_id,role,role_id,site_ids)
 values(invitation.organization_id,p_user_id,p_role,invitation.role_id,invitation.site_ids) on conflict(organization_id,user_id) do nothing;
 update public.organization_invites set accepted_by=p_user_id,accepted_at=now() where id=invitation.id;
 insert into public.audit_events(organization_id,actor_id,action,record_type,record_id)
 values(invitation.organization_id,p_user_id,'Invitation accepted','member',p_user_id::text);
 return invitation.organization_id;
end $$;
revoke all on function public.update_organization_member(uuid,uuid,uuid,text,text,boolean,uuid[],text[]),public.accept_organization_invite(text,uuid,text,text) from public,anon,authenticated;
grant execute on function public.update_organization_member(uuid,uuid,uuid,text,text,boolean,uuid[],text[]),public.accept_organization_invite(text,uuid,text,text) to service_role;
