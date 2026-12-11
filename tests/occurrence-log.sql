begin;
insert into public.app_users(id) values ('5c29392e-f64e-4917-9b04-ae4f0789b580'),('5c29392e-f64e-4917-9b04-ae4f0789b584');
insert into public.profiles(id,full_name) values ('5c29392e-f64e-4917-9b04-ae4f0789b580','Test officer'),('5c29392e-f64e-4917-9b04-ae4f0789b584','Other officer');
insert into public.organizations(id,name,slug,created_by) values ('5c29392e-f64e-4917-9b04-ae4f0789b581','Occurrence regression','occurrence-regression-5c29392e','5c29392e-f64e-4917-9b04-ae4f0789b580');
insert into public.sites(id,organization_id,name,code) values ('5c29392e-f64e-4917-9b04-ae4f0789b582','5c29392e-f64e-4917-9b04-ae4f0789b581','Test site','TEST'),('5c29392e-f64e-4917-9b04-ae4f0789b585','5c29392e-f64e-4917-9b04-ae4f0789b581','Other site','OTHER');
insert into public.organization_members(organization_id,user_id,role,site_ids) values ('5c29392e-f64e-4917-9b04-ae4f0789b581','5c29392e-f64e-4917-9b04-ae4f0789b580','officer',array['5c29392e-f64e-4917-9b04-ae4f0789b582'::uuid]),('5c29392e-f64e-4917-9b04-ae4f0789b581','5c29392e-f64e-4917-9b04-ae4f0789b584','officer',array['5c29392e-f64e-4917-9b04-ae4f0789b585'::uuid]);
set local role service_role;
select public.create_occurrence_entry('5c29392e-f64e-4917-9b04-ae4f0789b581','5c29392e-f64e-4917-9b04-ae4f0789b582','5c29392e-f64e-4917-9b04-ae4f0789b580','5c29392e-f64e-4917-9b04-ae4f0789b583','General','Patrol started');
select public.create_occurrence_entry('5c29392e-f64e-4917-9b04-ae4f0789b581','5c29392e-f64e-4917-9b04-ae4f0789b582','5c29392e-f64e-4917-9b04-ae4f0789b580','5c29392e-f64e-4917-9b04-ae4f0789b583','General','Patrol started');
do $$ declare denied boolean;begin
 if (select count(*) from public.operational_records where organization_id='5c29392e-f64e-4917-9b04-ae4f0789b581' and record_type='occurrences')<>1 then raise exception 'Retry duplicated entry';end if;
 denied:=false;begin perform public.create_occurrence_entry('5c29392e-f64e-4917-9b04-ae4f0789b581','5c29392e-f64e-4917-9b04-ae4f0789b582','5c29392e-f64e-4917-9b04-ae4f0789b584','5c29392e-f64e-4917-9b04-ae4f0789b586','General','Wrong site');exception when others then denied:=true;end;if not denied then raise exception 'Cross-site entry allowed';end if;
 denied:=false;begin update public.operational_records set payload='{}' where organization_id='5c29392e-f64e-4917-9b04-ae4f0789b581' and record_type='occurrences';exception when others then denied:=true;end;if not denied then raise exception 'Occurrence was editable';end if;
 denied:=false;begin delete from public.operational_records where organization_id='5c29392e-f64e-4917-9b04-ae4f0789b581' and record_type='occurrences';exception when others then denied:=true;end;if not denied then raise exception 'Occurrence was deletable';end if;
end $$;
reset role;
rollback;
select 'Occurrence checks passed' as result;
