begin;
insert into public.app_users(id) values ('7c29392e-f64e-4917-9b04-ae4f0789b580'),('7c29392e-f64e-4917-9b04-ae4f0789b581'),('7c29392e-f64e-4917-9b04-ae4f0789b582');
insert into public.organizations(id,name,slug,created_by) values ('7c29392e-f64e-4917-9b04-ae4f0789b583','Read regression','read-regression-7c29392e','7c29392e-f64e-4917-9b04-ae4f0789b580');
insert into public.organization_members(organization_id,user_id,role) values ('7c29392e-f64e-4917-9b04-ae4f0789b583','7c29392e-f64e-4917-9b04-ae4f0789b580','officer'),('7c29392e-f64e-4917-9b04-ae4f0789b583','7c29392e-f64e-4917-9b04-ae4f0789b581','officer'),('7c29392e-f64e-4917-9b04-ae4f0789b583','7c29392e-f64e-4917-9b04-ae4f0789b582','admin');
insert into public.operational_records(organization_id,record_type,reference,created_by,payload) values ('7c29392e-f64e-4917-9b04-ae4f0789b583','channels','dm-test','7c29392e-f64e-4917-9b04-ae4f0789b580','{"id":"dm-test","kind":"direct","participantIds":["7c29392e-f64e-4917-9b04-ae4f0789b580","7c29392e-f64e-4917-9b04-ae4f0789b581"]}');
insert into public.operational_records(organization_id,record_type,reference,created_by,payload,created_at) values ('7c29392e-f64e-4917-9b04-ae4f0789b583','messages','m1','7c29392e-f64e-4917-9b04-ae4f0789b580','{"id":"m1","channel":"dm-test"}',now()-interval '2 minutes'),('7c29392e-f64e-4917-9b04-ae4f0789b583','messages','m2','7c29392e-f64e-4917-9b04-ae4f0789b580','{"id":"m2","channel":"dm-test"}',now()-interval '1 minute');
set local role service_role;
do $$ declare earlier timestamptz; later timestamptz; denied boolean:=false;begin
 select created_at into earlier from public.operational_records where organization_id='7c29392e-f64e-4917-9b04-ae4f0789b583' and reference='m1';select created_at into later from public.operational_records where organization_id='7c29392e-f64e-4917-9b04-ae4f0789b583' and reference='m2';
 perform public.mark_communication_read('7c29392e-f64e-4917-9b04-ae4f0789b583','7c29392e-f64e-4917-9b04-ae4f0789b581','dm-test',later,false);
 perform public.mark_communication_read('7c29392e-f64e-4917-9b04-ae4f0789b583','7c29392e-f64e-4917-9b04-ae4f0789b581','dm-test',earlier,false);
 if (select read_through from public.communication_reads where organization_id='7c29392e-f64e-4917-9b04-ae4f0789b583' and user_id='7c29392e-f64e-4917-9b04-ae4f0789b581')<>later then raise exception 'Read position moved backwards';end if;
 begin perform public.mark_communication_read('7c29392e-f64e-4917-9b04-ae4f0789b583','7c29392e-f64e-4917-9b04-ae4f0789b582','dm-test',later,true);exception when others then denied:=true;end;if not denied then raise exception 'Nonparticipant marked direct message read';end if;
end $$;
reset role;
rollback;
select 'Communications read checks passed' as result;
