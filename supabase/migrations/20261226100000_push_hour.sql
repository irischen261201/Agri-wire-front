-- 使用者可選每天幾點推播（臺北時間），排程改成每小時檢查一次
alter table public.push_subscriptions
  add column notify_hour int not null default 8 check (notify_hour between 0 and 23);
select cron.unschedule('push-daily');
select cron.schedule('push-hourly', '0 * * * *', $$
  select net.http_post(
    url := 'https://bganqyvvmbccayqrviur.supabase.co/functions/v1/push',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select cron_secret from public.push_config)),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  )
$$);
