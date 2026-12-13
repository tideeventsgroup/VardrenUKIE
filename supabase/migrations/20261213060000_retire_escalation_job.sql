-- Applied at cut-over. Acknowledgements are gone from messaging, so the minute-by-minute escalation check is retired.
select cron.unschedule('opero-escalations');
