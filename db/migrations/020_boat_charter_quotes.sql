begin;
alter table rbc_go.jet_requests
  add column service text not null default 'jet' check (service in ('jet', 'boat'));
insert into rbc_go.schema_migrations(version) values (20);
commit;
