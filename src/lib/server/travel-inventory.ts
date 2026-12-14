import { getDb } from "./db";

import { tripPrice, type TravelOffer, type TravelQuery } from "../travel";
function validRoute(q: TravelQuery, charter: boolean) {
  const date = (s: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(s) &&
    !Number.isNaN(Date.parse(s)) &&
    new Date(s).toISOString().slice(0, 10) === s;
  return (
    !!q.to &&
    q.to.length <= 80 &&
    (q.service === "hotel" ||
      (!!q.from &&
        q.from.length <= 80 &&
        (q.service === "boat" ||
          q.from.toLowerCase() !== q.to.toLowerCase()))) &&
    date(q.start) &&
    q.start >=
      new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Bangkok" }).format(
        new Date(),
      ) &&
    (charter || q.service === "flight" || (date(q.end) && q.end > q.start)) &&
    Number.isInteger(q.guests) &&
    q.guests >= 1 &&
    q.guests <= 99
  );
}
export function validTrip(q: TravelQuery) {
  return (
    ["flight", "hotel", "bundle"].includes(q.service) && validRoute(q, false)
  );
}

export function validCharterTrip(q: TravelQuery) {
  return (q.service === "boat" || q.service === "jet") && validRoute(q, true);
}

export async function findTravelOffers(q: TravelQuery) {
  if (!process.env.DATABASE_URL || !validTrip(q)) return [];
  const sql = getDb();
  return sql<
    TravelOffer[]
  >`select id,kind,title,origin,destination,starts_on::text,ends_on::text,capacity,available,price_satang::text,package_satang::text
    from rbc_go.travel_inventory where starts_on=${q.start}::date and lower(destination)=lower(${q.to}) and available*capacity>=${q.guests}
    and ((kind='flight' and airline='EZY Airlines' and ${q.service}<>'hotel' and lower(origin)=lower(${q.from}))
      or (kind='hotel' and ${q.service}<>'flight' and ends_on=nullif(${q.service === "flight" ? "" : q.end},'')::date and (${q.service}<>'bundle' or package_satang<price_satang)))
    order by price_satang::bigint,title,id`;
}
export async function reserveTrip(
  customer: string,
  id: string,
  q: TravelQuery,
  flightId: string,
  hotelId: string,
  expected: number,
) {
  if (
    !id ||
    !validTrip(q) ||
    !!flightId !== (q.service !== "hotel") ||
    !!hotelId !== (q.service !== "flight") ||
    ![id, flightId, hotelId]
      .filter(Boolean)
      .every((s) => /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(s))
  )
    return false;
  const sql = getDb();
  return sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(hashtextextended(${id},0))`;
    const [existing] =
      await tx`select customer_id,flight_id,hotel_id,guests from rbc_go.travel_reservations where id=${id}`;
    if (existing)
      return (
        existing.customer_id === customer &&
        existing.flight_id === (flightId || null) &&
        existing.hotel_id === (hotelId || null) &&
        existing.guests === q.guests
      );
    const rows = await tx<
      TravelOffer[]
    >`select id,kind,title,origin,destination,starts_on::text,ends_on::text,capacity,available,price_satang::text,package_satang::text from rbc_go.travel_inventory where (kind='hotel' or airline='EZY Airlines') and id in (nullif(${flightId},'')::uuid,nullif(${hotelId},'')::uuid) order by id for update`;
    const flight = rows.find((r) => r.id === flightId && r.kind === "flight"),
      hotel = rows.find((r) => r.id === hotelId && r.kind === "hotel");
    const { rooms, separate, total } = tripPrice(flight, hotel, q.guests);
    if (
      (flightId && !flight) ||
      (hotelId && !hotel) ||
      rows.some(
        (r) =>
          r.starts_on !== q.start ||
          r.destination.toLowerCase() !== q.to.toLowerCase(),
      ) ||
      (flight &&
        (flight.available < q.guests ||
          flight.origin.toLowerCase() !== q.from.toLowerCase())) ||
      (hotel && (hotel.available < rooms || hotel.ends_on !== q.end)) ||
      (q.service === "bundle" && separate <= total) ||
      total !== expected
    )
      return false;
    if (flight)
      await tx`update rbc_go.travel_inventory set available=available-${q.guests} where id=${flight.id}`;
    if (hotel)
      await tx`update rbc_go.travel_inventory set available=available-${rooms} where id=${hotel.id}`;
    await tx`insert into rbc_go.travel_reservations(id,customer_id,flight_id,hotel_id,guests,rooms,separate_satang,total_satang) values(${id},${customer},nullif(${flightId},'')::uuid,nullif(${hotelId},'')::uuid,${q.guests},${rooms},${separate},${total})`;
    return true;
  });
}
export async function travelBookings(customer?: string, service?: string) {
  const sql = getDb();
  return sql`select r.id,r.guests,r.rooms,r.total_satang,r.separate_satang,f.title as flight,h.title as hotel,coalesce(f.starts_on,h.starts_on)::text as start,h.ends_on::text as finish,coalesce(f.destination,h.destination) as destination,a.display_name
   from rbc_go.travel_reservations r join rbc_go.accounts a on a.id=r.customer_id left join rbc_go.travel_inventory f on f.id=r.flight_id left join rbc_go.travel_inventory h on h.id=r.hotel_id
   where (${customer ?? null}::uuid is null or r.customer_id=${customer ?? null}::uuid)
     and (${service === "flight" || service === "bundle"} = false or r.flight_id is not null)
     and (${service === "hotel" || service === "bundle"} = false or r.hotel_id is not null)
     order by r.created_at desc limit 100`;
}

export async function upcomingOffers() {
  if (!process.env.DATABASE_URL) return [];
  const sql = getDb();
  return sql<
    TravelOffer[]
  >`select id,kind,title,origin,destination,starts_on::text,ends_on::text,capacity,available,price_satang::text,package_satang::text from rbc_go.travel_inventory
 where (kind='hotel' or airline='EZY Airlines') and available>0 and starts_on >= (now() at time zone 'Asia/Bangkok')::date order by starts_on,kind,id limit 12`;
}

export async function homePackages() {
  if (!process.env.DATABASE_URL) return [];
  const sql = getDb();
  return sql<import("../travel").HomePackage[]>`
    select f.id as flight_id, h.id as hotel_id, f.title as flight, h.title as hotel,
      f.origin, f.destination, f.starts_on::text as start, h.ends_on::text as end,
      h.ends_on-h.starts_on as nights, f.price_satang+h.price_satang as separate,
      f.price_satang+h.package_satang as total
    from rbc_go.travel_inventory f join rbc_go.travel_inventory h
      on f.starts_on=h.starts_on and lower(f.destination)=lower(h.destination)
    where f.kind='flight' and f.airline='EZY Airlines' and h.kind='hotel' and f.available>0 and h.available>0
      and h.package_satang<h.price_satang and f.starts_on>=(now() at time zone 'Asia/Bangkok')::date
    order by f.starts_on,total,f.id,h.id limit 3`;
}
