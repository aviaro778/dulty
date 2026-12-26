-- Optional schedules. Run once in the Supabase SQL editor after enabling pg_cron and pg_net.
select cron.schedule('dulty-refund-stale', '*/10 * * * *', $$select public.refund_stale_generations()$$);
select cron.schedule('dulty-renew-credits', '5 * * * *', $$select public.renew_credits()$$);

-- Nightly text-model sync. New rows arrive as 'candidate' and wait for an admin.
select cron.schedule('dulty-sync-models', '20 1 * * *', $$
  select net.http_post(
    url := '<SUPABASE_URL>/functions/v1/sync-models',
    headers := jsonb_build_object('x-sync-secret', '<SYNC_SECRET>')
  )
$$);
