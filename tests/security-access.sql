-- Read-only regression checks for the server-owned local-auth boundary.
do $$
declare app_table text; caller text; protected_function text;
begin
 foreach app_table in array array['app_users','profiles','organizations','organization_members','sites','shifts','incidents','notebook_entries','form_submissions','operational_records','evidence_items','evidence_custody_events','evidence_shares','emergency_alerts','audit_events','statement_approvals','organization_settings','organization_invites','document_versions','retention_review_runs','communication_reads']
 loop
  foreach caller in array array['anon','authenticated']
  loop
   if has_table_privilege(caller,'public.'||app_table,'SELECT') or
      has_table_privilege(caller,'public.'||app_table,'INSERT') or
      has_table_privilege(caller,'public.'||app_table,'UPDATE') or
      has_table_privilege(caller,'public.'||app_table,'DELETE') then
     raise exception 'Browser role % can access % directly',caller,app_table;
   end if;
  end loop;
 end loop;
 foreach protected_function in array array['public.create_occurrence_entry(uuid,uuid,uuid,uuid,text,text)','public.create_message_attachment(uuid,uuid,text,text,jsonb,boolean)','public.mark_communication_read(uuid,uuid,text,timestamptz,boolean)']
 loop
  foreach caller in array array['anon','authenticated']
  loop
   if has_function_privilege(caller,protected_function,'EXECUTE') then raise exception 'Browser role % can call %',caller,protected_function;end if;
  end loop;
 end loop;
 if exists (
  select 1 from pg_constraint c join pg_class t on t.oid=c.conrelid join pg_namespace n on n.oid=t.relnamespace
  where c.contype='f' and c.confrelid='auth.users'::regclass and n.nspname='public'
 ) then raise exception 'Application identities still depend on Supabase Auth'; end if;
 if has_function_privilege('anon','public.complete_statement_approval(text,text,text,text,text)','EXECUTE') or
    has_function_privilege('authenticated','public.complete_statement_approval(text,text,text,text,text)','EXECUTE') then
  raise exception 'Statement completion must be server-only';
 end if;
end $$;
select 'Local-auth database boundary checks passed' as result;
