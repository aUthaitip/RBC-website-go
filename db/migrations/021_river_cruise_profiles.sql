begin;
create table rbc_go.river_cruise_profiles (
  cruise_id text primary key,
  description text not null default '' check (length(description) <= 3000),
  base_price_satang integer check (base_price_satang between 1 and 100000000),
  photo bytea,
  revision integer not null default 0
);
insert into rbc_go.river_cruise_profiles(cruise_id) values ('alangka'), ('unicorn'), ('viva-alangka');
insert into rbc_go.schema_migrations(version) values (21);
commit;
