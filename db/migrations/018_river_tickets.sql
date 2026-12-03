begin;
create table rbc_go.river_departures (
  id uuid primary key default gen_random_uuid(),
  title text not null, pier text not null, instructions text not null,
  departs_at timestamptz not null,
  price_satang integer not null check(price_satang > 0),
  available integer not null check(available >= 0)
);
create index river_next_departures on rbc_go.river_departures(departs_at);
create table rbc_go.river_tickets (
  id uuid primary key, departure_id uuid not null references rbc_go.river_departures(id),
  customer_id uuid not null references rbc_go.accounts(id),
  quantity integer not null check(quantity between 1 and 99),
  total_satang bigint not null check(total_satang > 0),
  booked_at timestamptz not null default now(), collected_at timestamptz
);
create index river_customer_tickets on rbc_go.river_tickets(customer_id,booked_at desc);
insert into rbc_go.schema_migrations(version) values(18);
commit;
