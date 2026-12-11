begin;
insert into public.app_users(id) values ('6c29392e-f64e-4917-9b04-ae4f0789b580'),('6c29392e-f64e-4917-9b04-ae4f0789b581'),('6c29392e-f64e-4917-9b04-ae4f0789b582');
insert into public.organizations(id,name,slug,created_by) values ('6c29392e-f64e-4917-9b04-ae4f0789b583','Comms regression','comms-regression-6c29392e','6c29392e-f64e-4917-9b04-ae4f0789b580');
insert into public.organization_members(organization_id,user_id,role) values ('6c29392e-f64e-4917-9b04-ae4f0789b583','6c29392e-f64e-4917-9b04-ae4f0789b580','officer'),('6c29392e-f64e-4917-9b04-ae4f0789b583','6c29392e-f64e-4917-9b04-ae4f0789b581','officer'),('6c29392e-f64e-4917-9b04-ae4f0789b583','6c29392e-f64e-4917-9b04-ae4f0789b582','admin');
insert into public.operational_records(organization_id,record_type,reference,created_by,payload) values ('6c29392e-f64e-4917-9b04-ae4f0789b583','channels','dm-test','6c29392e-f64e-4917-9b04-ae4f0789b580','{"id":"dm-test","kind":"direct","participantIds":["6c29392e-f64e-4917-9b04-ae4f0789b580","6c29392e-f64e-4917-9b04-ae4f0789b581"]}');
set local role service_role;
select public.create_message_attachment('6c29392e-f64e-4917-9b04-ae4f0789b583','6c29392e-f64e-4917-9b04-ae4f0789b580','dm-test','MSG-TEST',jsonb_build_object('id','MSG-TEST','channel','dm-test','file',jsonb_build_object('path','6c29392e-f64e-4917-9b04-ae4f0789b583/messages/test','name','x.txt','sha256',repeat('a',64))),false);
do $$ declare denied boolean:=false; begin
 begin perform public.create_message_attachment('6c29392e-f64e-4917-9b04-ae4f0789b583','6c29392e-f64e-4917-9b04-ae4f0789b582','dm-test','MSG-OTHER',jsonb_build_object('id','MSG-OTHER','channel','dm-test','file',jsonb_build_object('path','6c29392e-f64e-4917-9b04-ae4f0789b583/messages/test2','name','x.txt','sha256',repeat('b',64))),true);exception when others then denied:=true;end;
 if not denied then raise exception 'Nonparticipant could upload to private channel';end if;
end $$;
reset role;
rollback;
select 'Message attachment access checks passed' as result;
