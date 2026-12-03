begin;
alter table rbc_go.river_departures
  add column ends_at timestamptz check (ends_at > departs_at),
  add column cancellation text,
  add column child_price_satang integer check (child_price_satang >= 0),
  add column child_ages text,
  add column boat_photo bytea,
  add constraint river_child_fare check ((child_price_satang is null) = (child_ages is null));
alter table rbc_go.river_tickets add column children integer not null default 0 check (children >= 0 and children < quantity);
insert into rbc_go.schema_migrations(version) values(19);
commit;
