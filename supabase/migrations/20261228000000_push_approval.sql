-- 由官方資料產生的風險消息，要管理者核准才會推播。沒有紀錄就是待核准。
create table public.push_approvals (
  notice_id text primary key check (length(notice_id) <= 60),
  title text not null,
  body text not null,
  approved boolean not null,
  decided_by uuid not null references auth.users (id),
  decided_at timestamptz not null default now()
);

-- 可以核准的人。帳號在 Supabase 的 Authentication 建立後，再把 user_id 加進來
create table public.push_admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

alter table public.push_approvals enable row level security;
alter table public.push_admins enable row level security;
revoke all on public.push_approvals, public.push_admins from anon, authenticated;
grant select, insert, update on public.push_approvals to service_role;
grant select on public.push_admins to service_role;
create index push_approvals_decided_by on public.push_approvals (decided_by);
