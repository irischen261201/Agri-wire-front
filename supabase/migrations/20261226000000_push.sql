-- 推播訂閱。只有 Edge Function（service role）能讀寫，瀏覽器不能直接存取。
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

create table public.push_config (
  id int primary key default 1 check (id = 1),
  cron_secret text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  vapid_public text,
  vapid_private text
);
insert into public.push_config default values;

create table public.push_subscriptions (
  endpoint text primary key check (length(endpoint) <= 1000),
  p256dh text not null check (length(p256dh) <= 200),
  auth text not null check (length(auth) <= 100),
  quote_day int not null check (quote_day between 1 and 28),
  lead_days int not null check (lead_days between 1 and 7),
  products text[] not null default '{}',
  sent text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.push_config enable row level security;
alter table public.push_subscriptions enable row level security;
revoke all on public.push_config, public.push_subscriptions from anon, authenticated;
grant select, update on public.push_config to service_role;
grant select, insert, update, delete on public.push_subscriptions to service_role;

-- 每天 00:00 UTC＝臺北早上 8 點
select cron.schedule('push-daily', '0 0 * * *', $$
  select net.http_post(
    url := 'https://bganqyvvmbccayqrviur.supabase.co/functions/v1/push',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select cron_secret from public.push_config)),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  )
$$);
