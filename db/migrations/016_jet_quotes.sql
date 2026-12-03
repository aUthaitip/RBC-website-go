begin;
create table rbc_go.jet_requests (
 id uuid primary key,
 customer_id uuid not null references rbc_go.accounts(id),
 origin text not null, destination text not null, departure date not null,
 guests integer not null check(guests between 1 and 99),
 contact text not null, details text not null default '',
 status text not null default 'requested' check(status in ('requested','offered','confirmed')),
 offer text, price_satang bigint check(price_satang>0),
 revision integer not null default 0, created_at timestamptz not null default now()
);
create index jet_customer on rbc_go.jet_requests(customer_id,created_at desc);
insert into rbc_go.schema_migrations(version) values(16);
commit;
