-- Applies each organisation's chosen retention period every night. Organisations that have not chosen one keep everything.
-- Held conversations and incident conversations are skipped inside chat_purge_expired.
create function public.chat_run_retention() returns integer
language plpgsql security invoker set search_path='' as $$
declare r record; total integer := 0; res jsonb;
begin
 for r in select organization_id from public.chat_settings where retention_days is not null loop
  res := public.chat_purge_expired(r.organization_id);
  total := total + coalesce((res->>'purged')::integer, 0);
 end loop;
 return total;
end;
$$;
revoke all on function public.chat_run_retention() from public, anon, authenticated;
grant execute on function public.chat_run_retention() to service_role;
select cron.schedule('opero-chat-retention', '30 2 * * *', 'select public.chat_run_retention()');
