create index communications_message_channel_idx on public.operational_records
 (organization_id, (payload->>'channel'), created_at desc)
 where record_type = 'messages';
