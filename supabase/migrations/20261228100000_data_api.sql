-- 官方資料與業者資料。放在 agri 而不是 public，Supabase 的自動 API 不會開放，只有 Edge Function `api` 讀寫。
create schema if not exists agri;
revoke all on schema agri from public;

create table agri.products (product_id text primary key, name_zh text not null, category text not null);
create table agri.markets (market_code int primary key, market_name text not null, name_in_source text not null);
create table agri.countries (country_name_zh text primary key);
create table agri.product_code_maps (
  map_id int primary key, product_id text not null references agri.products, code_system text not null, external_code text not null,
  code_name text, origin text not null, series_role text not null, in_domestic_total boolean not null, is_benchmark boolean not null,
  valid_from date, valid_to date, mapping_status text not null, decision_note text,
  unique (code_system, external_code)
);
create table agri.market_prices (
  trade_date date not null, market_code int not null references agri.markets, product_id text not null references agri.products,
  crop_code text not null, crop_name text, upper_price numeric, middle_price numeric, lower_price numeric,
  avg_price numeric not null, volume_kg numeric not null,
  primary key (product_id, trade_date, market_code, crop_code)
);
create table agri.market_closures (closure_date date not null, market_code int not null references agri.markets, primary key (closure_date, market_code));
create table agri.seedling_reports (
  product_id text not null references agri.products, period_start date not null, period_end date not null, harvest_start date not null, harvest_end date not null,
  seedling_count bigint, avg_3yr_count bigint, comparison_pct numeric, comparison_pct_calc numeric, warning_level text, dq_flag text, revision_no int not null,
  primary key (product_id, period_start, revision_no)
);
create table agri.typhoon_events (
  typhoon_id text primary key, name_zh text not null, name_en text not null, path_class text, event_type text not null,
  sea_warning_issued_at timestamptz, land_warning_issued_at timestamptz, land_warning_lifted_at timestamptz, sea_warning_lifted_at timestamptz,
  d0_date date, in_event_analysis boolean not null, analysis_note text, detail_url text not null, transcribed_by text, transcribed_at date,
  review_status text not null default 'PENDING_REVIEW' check (review_status in ('PENDING_REVIEW', 'APPROVED', 'REJECTED')),
  reviewed_by uuid references auth.users (id) on delete set null, reviewed_at timestamptz
);
create table agri.typhoon_warning_snapshots (
  snapshot_at timestamptz not null, info_seq int not null, event text, headline text, typhoon_name text, effective timestamptz, expires timestamptz, description_text text,
  primary key (snapshot_at, info_seq)
);
create table agri.weather_stations (station_id text primary key, station_name text not null, county text not null, township text not null, station_role text not null, gap_note text);
create table agri.weather_station_products (
  station_id text not null references agri.weather_stations, product_id text not null references agri.products, production_rank_113 int, township_note text, gap_note text,
  primary key (station_id, product_id)
);
create table agri.weather_daily (
  station_id text not null references agri.weather_stations, obs_date date not null,
  temp_mean_c numeric, temp_max_c numeric, temp_min_c numeric, wind_speed_ms numeric, gust_ms numeric, precip_mm numeric,
  primary key (station_id, obs_date)
);
create table agri.monthly_imports (
  trade_month date not null, commodity_code text not null, product_id text not null references agri.products, country_name_zh text not null references agri.countries,
  net_weight_kg numeric not null, value_usd numeric, value_twd numeric, revision_no int not null,
  primary key (trade_month, commodity_code, country_name_zh, revision_no)
);
create index on agri.monthly_imports (product_id, trade_month);

-- 每張表最近一次載入的結果，給「資料狀態」頁
create table agri.data_loads (table_name text primary key, row_count int not null, source_path text not null, loaded_at timestamptz not null default now());

-- 業者自己的資料，只回傳本人的
create table agri.watchlists (
  user_id uuid primary key references auth.users (id) on delete cascade, products text[] not null, updated_at timestamptz not null default now()
);
create table agri.replays (
  id bigint generated always as identity primary key, user_id uuid not null references auth.users (id) on delete cascade,
  product_id text not null references agri.products, as_of date not null, weeks int not null check (weeks between 1 and 12),
  price numeric not null, other numeric not null, qty numeric not null, locked_at timestamptz not null default now()
);
create index on agri.replays (user_id, locked_at desc);
create index on agri.typhoon_events (reviewed_by);
