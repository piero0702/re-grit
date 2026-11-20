-- Calls the app's reminder endpoint every minute (sends push reminders + timer alerts).
-- Before running: deploy to Vercel, then replace the two placeholders below.
--   <YOUR_APP_URL>    e.g. https://mis-habitos.vercel.app
--   <YOUR_CRON_SECRET> same value as CRON_SECRET in Vercel env vars

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'habit-reminders',
  '* * * * *',
  $$
  select net.http_get(
    url := '<YOUR_APP_URL>/api/cron/reminders',
    headers := jsonb_build_object('Authorization', 'Bearer <YOUR_CRON_SECRET>'),
    timeout_milliseconds := 20000
  );
  $$
);

-- To remove it later:  select cron.unschedule('habit-reminders');
