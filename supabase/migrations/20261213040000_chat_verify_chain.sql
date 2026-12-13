-- Recomputes a channel's integrity chain. A message that was changed shows as a break; messages removed by the retention
-- policy show as gaps, which are expected and are not counted as breaks.
create function public.chat_verify_chain(p_channel_id uuid) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
declare r record; prev text; prev_seq bigint := 0; checked integer := 0; first_bad bigint; gaps integer := 0; expected text;
begin
 for r in select * from public.chat_messages where channel_id = p_channel_id order by seq loop
  if r.seq <> prev_seq + 1 then gaps := gaps + 1; prev := null; end if;
  if r.seq = prev_seq + 1 or r.seq = 1 then
   expected := public.chat_message_hash(prev, r.id, r.seq, coalesce(r.sender_user_id::text, r.sender_client_id::text, r.sender_label), r.body, r.created_at);
   checked := checked + 1;
   if expected is distinct from r.integrity and first_bad is null then first_bad := r.seq; end if;
  end if;
  prev := r.integrity; prev_seq := r.seq;
 end loop;
 return jsonb_build_object('checked', checked, 'ok', first_bad is null, 'firstBadSeq', first_bad, 'gaps', gaps);
end;
$$;
revoke all on function public.chat_verify_chain(uuid) from public, anon, authenticated;
grant execute on function public.chat_verify_chain(uuid) to service_role;
