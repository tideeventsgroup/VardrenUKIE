begin;
insert into public.app_users(id) values ('4c29392e-f64e-4917-9b04-ae4f0789b580');
insert into public.organizations(id,name,slug,created_by) values ('4c29392e-f64e-4917-9b04-ae4f0789b581','Upload regression','upload-regression-4c29392e','4c29392e-f64e-4917-9b04-ae4f0789b580');
insert into public.sites(id,organization_id,name,code) values ('4c29392e-f64e-4917-9b04-ae4f0789b582','4c29392e-f64e-4917-9b04-ae4f0789b581','Test site','TEST');
insert into public.organization_members(organization_id,user_id,role) values ('4c29392e-f64e-4917-9b04-ae4f0789b581','4c29392e-f64e-4917-9b04-ae4f0789b580','admin');
set local role service_role;
select public.create_uploaded_document('4c29392e-f64e-4917-9b04-ae4f0789b581','4c29392e-f64e-4917-9b04-ae4f0789b582','4c29392e-f64e-4917-9b04-ae4f0789b580','DOC-TEST','{"id":"DOC-TEST","ref":"DOC-TEST","siteId":"4c29392e-f64e-4917-9b04-ae4f0789b582","status":"draft"}');
reset role;
do $$ begin
 if not exists(select 1 from public.operational_records where organization_id='4c29392e-f64e-4917-9b04-ae4f0789b581' and reference='DOC-TEST') or not exists(select 1 from public.audit_events where organization_id='4c29392e-f64e-4917-9b04-ae4f0789b581' and record_id='DOC-TEST' and action='Document uploaded') then raise exception 'Document and audit were not both saved'; end if;
 if has_function_privilege('anon','public.create_uploaded_document(uuid,uuid,uuid,text,jsonb)','EXECUTE') or has_function_privilege('authenticated','public.create_uploaded_document(uuid,uuid,uuid,text,jsonb)','EXECUTE') then raise exception 'Browser role can call upload function';end if;
end $$;
rollback;
select 'Document upload transaction checks passed' as result;
