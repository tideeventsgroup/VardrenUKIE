create function public.create_uploaded_document(p_organization_id uuid,p_site_id uuid,p_actor_id uuid,p_reference text,p_payload jsonb)
returns void language plpgsql security invoker set search_path='' as $$
begin
 if not exists(select 1 from public.organization_members where organization_id=p_organization_id and user_id=p_actor_id and not disabled)
 or not exists(select 1 from public.sites where organization_id=p_organization_id and id=p_site_id and active)
 or p_payload->>'ref' is distinct from p_reference or p_payload->>'id' is distinct from p_reference
 or p_payload->>'siteId' is distinct from p_site_id::text or p_payload->>'status' is distinct from 'draft'
 then raise exception 'Invalid document upload'; end if;
 insert into public.operational_records(organization_id,site_id,record_type,reference,created_by,payload)
 values(p_organization_id,p_site_id,'documents',p_reference,p_actor_id,p_payload);
 insert into public.audit_events(organization_id,actor_id,action,record_type,record_id)
 values(p_organization_id,p_actor_id,'Document uploaded','document',p_reference);
end;
$$;
revoke all on function public.create_uploaded_document(uuid,uuid,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.create_uploaded_document(uuid,uuid,uuid,text,jsonb) to service_role;
