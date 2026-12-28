-- 備份用的簽章金鑰。只有 Edge Function `backup` 會讀，私鑰不離開這個資料庫
create table public.backup_config (
  id int primary key default 1 check (id = 1),
  private_key jsonb not null,
  public_key jsonb not null
);
alter table public.backup_config enable row level security;
revoke all on public.backup_config from anon, authenticated, service_role;

-- 每天 19:00 UTC＝臺北凌晨 3 點
select cron.schedule('backup-daily', '0 19 * * *', $$
  select net.http_post(
    url := 'https://bganqyvvmbccayqrviur.supabase.co/functions/v1/backup',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select cron_secret from public.push_config)),
    body := '{}'::jsonb,
    timeout_milliseconds := 150000
  )
$$);
