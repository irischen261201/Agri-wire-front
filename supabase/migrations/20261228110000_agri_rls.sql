-- 第二層保護：就算以後不小心開放 agri schema，沒有政策也讀不到。Edge Function 用資料表擁有者連線，不受影響。
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'agri' loop
    execute format('alter table agri.%I enable row level security', t.tablename);
  end loop;
end $$;
