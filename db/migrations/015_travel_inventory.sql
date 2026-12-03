begin;
-- Each row is a supplier allotment for a specific departure or complete stay.
create table rbc_go.travel_inventory (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('flight','hotel')),
  title text not null check (length(trim(title)) between 1 and 150),
  origin text not null,
  destination text not null check (length(trim(destination)) between 1 and 80),
  starts_on date not null,
  ends_on date not null,
  capacity integer not null check (capacity between 1 and 20),
  available integer not null check (available between 0 and 100000),
  price_satang bigint not null check (price_satang between 1 and 10000000000),
  package_satang bigint not null check (package_satang between 1 and price_satang),
  check ((kind='flight' and origin<>'' and starts_on=ends_on and capacity=1 and package_satang=price_satang)
      or (kind='hotel' and origin='' and ends_on>starts_on))
);
create index travel_search on rbc_go.travel_inventory (kind,starts_on,lower(destination));
create table rbc_go.travel_reservations (
  id uuid primary key,
  customer_id uuid not null references rbc_go.accounts(id),
  flight_id uuid references rbc_go.travel_inventory(id),
  hotel_id uuid references rbc_go.travel_inventory(id),
  guests integer not null check (guests between 1 and 99),
  rooms integer not null check (rooms between 0 and 99),
  separate_satang bigint not null,
  total_satang bigint not null check(total_satang>0 and total_satang<=separate_satang),
  created_at timestamptz not null default now(),
  check(flight_id is not null or hotel_id is not null)
);
create index travel_customer on rbc_go.travel_reservations(customer_id,created_at desc);
insert into rbc_go.schema_migrations(version) values(15);
commit;
