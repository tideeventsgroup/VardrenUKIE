begin;
insert into public.app_users(id) values ('dc29392e-f64e-4917-9b04-ae4f0789b580'),('dc29392e-f64e-4917-9b04-ae4f0789b581');
insert into public.organizations(id,name,slug,created_by) values ('dc29392e-f64e-4917-9b04-ae4f0789b582','Administration test','administration-regression-dc29392e','dc29392e-f64e-4917-9b04-ae4f0789b580');
insert into public.organization_members(organization_id,user_id,role) values ('dc29392e-f64e-4917-9b04-ae4f0789b582','dc29392e-f64e-4917-9b04-ae4f0789b580','admin'),('dc29392e-f64e-4917-9b04-ae4f0789b582','dc29392e-f64e-4917-9b04-ae4f0789b581','officer');
do $$
declare denied boolean := false;
begin
 begin
 perform public.update_organization_member('dc29392e-f64e-4917-9b04-ae4f0789b582','dc29392e-f64e-4917-9b04-ae4f0789b580','dc29392e-f64e-4917-9b04-ae4f0789b580','officer','security-officer',false,'{}','{}');
 exception when others then denied:=true;end;
 if not denied then raise exception 'Last administrator can be removed';end if;
 denied:=false;
 begin
 perform public.update_organization_member('dc29392e-f64e-4917-9b04-ae4f0789b582','dc29392e-f64e-4917-9b04-ae4f0789b581','dc29392e-f64e-4917-9b04-ae4f0789b581','admin','org-admin',false,'{}','{}');
 exception when others then denied:=true;end;
 if not denied then raise exception 'Officer can promote themselves';end if;
end $$;
rollback;
select 'Administration access checks passed' as result;
