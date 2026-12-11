alter table public.organization_members add column qualifications text[] not null default '{}';
create or replace function public.update_organization_member(
 p_organization_id uuid,p_actor uuid,p_user_id uuid,p_role text,p_role_id text,p_disabled boolean,p_site_ids uuid[],p_qualifications text[]
) returns void language plpgsql security invoker set search_path = '' as $$
begin
 perform 1 from public.organizations where id=p_organization_id for update;
 if not exists(select 1 from public.organization_members where organization_id=p_organization_id and user_id=p_actor and role='admin' and not disabled) then raise exception 'Organization administrator required';end if;
 if not exists(select 1 from public.organization_members where organization_id=p_organization_id and user_id=p_user_id) then raise exception 'Member not found';end if;
 if (p_disabled or p_role<>'admin') and exists(select 1 from public.organization_members where organization_id=p_organization_id and user_id=p_user_id and role='admin' and not disabled)
 and (select count(*) from public.organization_members where organization_id=p_organization_id and role='admin' and not disabled)<=1 then raise exception 'Keep at least one active administrator';end if;
 if exists(select 1 from unnest(p_site_ids) s where not exists(select 1 from public.sites where id=s and organization_id=p_organization_id)) then raise exception 'Invalid site assignment';end if;
 update public.organization_members set role=p_role,role_id=p_role_id,disabled=p_disabled,site_ids=p_site_ids,qualifications=p_qualifications where organization_id=p_organization_id and user_id=p_user_id;
 insert into public.audit_events(organization_id,actor_id,action,record_type,record_id) values(p_organization_id,p_actor,'Membership updated','member',p_user_id::text);
end $$;
