begin;
-- The in-house inventory owner has no supplier application or portal members.
alter table rbc_go.partners alter column application_id drop not null;
create unique index partners_one_house_owner on rbc_go.partners ((true))
  where application_id is null;
create or replace function rbc_go.notify_booking_change() returns trigger language plpgsql as $$
declare
  recipient_email text;
  subject_line text;
begin
  if TG_OP = 'UPDATE' and new.status = old.status then return new; end if;
  subject_line := 'RBC GO booking ' || left(new.id::text, 8) || ': ' || new.status;
  select email into recipient_email from rbc_go.accounts where id = new.customer_account_id;
  if recipient_email is not null then
    insert into rbc_go.email_outbox(booking_id, dedupe_key, recipient, subject, body, relative_path)
    values(new.id, new.id::text || ':' || new.status || ':customer', recipient_email,
      subject_line, 'Your booking status has changed. Sign in to review the latest details.',
      '/th/partner-bookings/' || new.id::text)
    on conflict(dedupe_key) do nothing;
  end if;
  insert into rbc_go.email_outbox(booking_id, dedupe_key, recipient, subject, body, relative_path)
  select new.id, new.id::text || ':' || new.status || ':admin:' || accounts.id::text,
    accounts.email, subject_line, 'Open the RBC GO workspace to review this booking.', '/th/operations/travel'
  from rbc_go.staff_members staff join rbc_go.accounts accounts on accounts.id = staff.account_id
  where staff.role = 'admin' and accounts.email is not null
  on conflict(dedupe_key) do nothing;
  return new;
end $$;

insert into rbc_go.schema_migrations(version) values(17);
commit;
