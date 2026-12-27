-- 農業部的年度生產資料：農情調查（各期作、鄉鎮）和果品生產概況（柳橙株數）
create table agri.crop_survey (
  product_id text not null references agri.products, year int not null, season text not null check (season in ('全年', '裡作', '一期作', '二期作')),
  county text not null, township text not null, planted_ha numeric not null, harvested_ha numeric not null, production_kg numeric not null,
  primary key (product_id, year, season, county, township)
);
create table agri.fruit_production (
  product_id text not null references agri.products, year int not null, county text not null,
  planted_trees int not null, harvested_trees int not null, planted_ha numeric not null, harvested_ha numeric not null, production_kg numeric not null,
  primary key (product_id, year, county)
);
alter table agri.crop_survey enable row level security;
alter table agri.fruit_production enable row level security;
