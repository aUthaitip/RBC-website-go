begin;
alter table rbc_go.travel_inventory add column airline text,
  add constraint travel_inventory_airline check (airline is null or (kind = 'flight' and airline = 'EZY Airlines'));
insert into rbc_go.schema_migrations(version) values (22);
commit;
