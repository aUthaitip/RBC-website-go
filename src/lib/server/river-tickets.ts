import { getDb } from "./db";

export type RiverDeparture = {
  id: string;
  title: string;
  pier: string;
  instructions: string;
  departure: string;
  price_satang: number;
  available: number;
  finish: string | null;
  cancellation: string | null;
  child_price_satang: number | null;
  child_ages: string | null;
  has_photo: boolean;
};

export async function riverDepartures() {
  if (!process.env.DATABASE_URL) return [];
  return getDb()<RiverDeparture[]>`
    select id,title,pier,instructions,to_char(departs_at at time zone 'Asia/Bangkok','YYYY-MM-DD HH24:MI') as departure,
      available,price_satang, cancellation,child_price_satang,child_ages,boat_photo is not null as has_photo,
      to_char(ends_at at time zone 'Asia/Bangkok','YYYY-MM-DD HH24:MI') as finish from rbc_go.river_departures
    where departs_at > now() and available > 0 order by departs_at,id`;
}

export async function reserveRiverTickets(
  customer: string,
  reference: string,
  departure: string,
  quantity: number,
  unitPrice: number,
  children = 0,
  childPrice = 0,
) {
  const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;
  if (
    !uuid.test(reference) ||
    !uuid.test(departure) ||
    !Number.isInteger(quantity) ||
    !Number.isInteger(children) ||
    children < 0 ||
    children >= quantity ||
    !Number.isSafeInteger(childPrice) ||
    childPrice < 0 ||
    quantity < 1 ||
    quantity > 99 ||
    !Number.isSafeInteger(unitPrice) ||
    unitPrice < 1
  )
    return false;
  return getDb().begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(hashtextextended(${reference},0))`;
    const [prior] =
      await tx`select customer_id,departure_id,quantity,children,total_satang from rbc_go.river_tickets where id=${reference}`;
    if (prior)
      return (
        prior.customer_id === customer &&
        prior.departure_id === departure &&
        prior.quantity === quantity &&
        prior.children === children &&
        Number(prior.total_satang) ===
          (quantity - children) * unitPrice + children * childPrice
      );
    const [row] =
      await tx`update rbc_go.river_departures set available=available-${quantity} where id=${departure} and available>=${quantity} and departs_at>now() and price_satang=${unitPrice} and (${children}::integer=0 or child_price_satang=${childPrice}) returning price_satang,child_price_satang`;
    if (!row) return false;
    await tx`insert into rbc_go.river_tickets(id,customer_id,departure_id,quantity,children,total_satang) values(${reference},${customer},${departure},${quantity},${children},${(quantity - children) * row.price_satang + children * (row.child_price_satang ?? 0)})`;
    return true;
  });
}

export async function riverTickets(customer?: string, ticketId?: string) {
  return getDb()`select t.id,t.quantity,t.children,t.total_satang,t.collected_at,d.title,d.pier,
    to_char(d.departs_at at time zone 'Asia/Bangkok','YYYY-MM-DD HH24:MI') as departure,d.instructions
    from rbc_go.river_tickets t join rbc_go.river_departures d on d.id=t.departure_id
    where (${customer ?? null}::uuid is null or t.customer_id=${customer ?? null}::uuid) and (${ticketId ?? null}::uuid is null or t.id=${ticketId ?? null}::uuid) order by t.booked_at desc`;
}
