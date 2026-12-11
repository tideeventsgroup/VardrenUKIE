begin;
insert into public.app_users(id) values ('8c29392e-f64e-4917-9b04-ae4f0789b580');
insert into public.organizations(id,name,slug,created_by) values ('8c29392e-f64e-4917-9b04-ae4f0789b581','Site test','comms-site-test-8c29392e','8c29392e-f64e-4917-9b04-ae4f0789b580');
insert into public.sites(id,organization_id,name,code) values ('8c29392e-f64e-4917-9b04-ae4f0789b582','8c29392e-f64e-4917-9b04-ae4f0789b581','Site A','SITEA'),('8c29392e-f64e-4917-9b04-ae4f0789b583','8c29392e-f64e-4917-9b04-ae4f0789b581','Site B','SITEB');
insert into public.organization_members(organization_id,user_id,role,site_ids) values ('8c29392e-f64e-4917-9b04-ae4f0789b581','8c29392e-f64e-4917-9b04-ae4f0789b580','officer',array['8c29392e-f64e-4917-9b04-ae4f0789b582'::uuid]);
insert into public.operational_records(organization_id,record_type,reference,created_by,payload) values ('8c29392e-f64e-4917-9b04-ae4f0789b581','channels','site-a','8c29392e-f64e-4917-9b04-ae4f0789b580','{"id":"site-a","kind":"site","siteId":"8c29392e-f64e-4917-9b04-ae4f0789b582"}'),('8c29392e-f64e-4917-9b04-ae4f0789b581','channels','site-b','8c29392e-f64e-4917-9b04-ae4f0789b580','{"id":"site-b","kind":"site","siteId":"8c29392e-f64e-4917-9b04-ae4f0789b583"}');
set local role service_role;
insert into public.operational_records(organization_id,record_type,reference,created_by,payload) values ('8c29392e-f64e-4917-9b04-ae4f0789b581','messages','message-a','8c29392e-f64e-4917-9b04-ae4f0789b580','{"id":"message-a","channel":"site-a"}');
do $$ declare denied boolean:=false;begin
 begin insert into public.operational_records(organization_id,record_type,reference,created_by,payload) values ('8c29392e-f64e-4917-9b04-ae4f0789b581','messages','message-b','8c29392e-f64e-4917-9b04-ae4f0789b580','{"id":"message-b","channel":"site-b"}');exception when others then denied:=true;end;
 if not denied then raise exception 'Member sent a message outside their assigned site';end if;
end $$;
reset role;
rollback;
select 'Communications site checks passed' as result;
