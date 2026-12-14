import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { getDb } from "../src/lib/server/db";
import {
  findTravelOffers,
  reserveTrip,
  validCharterTrip,
  validTrip,
} from "../src/lib/server/travel-inventory";
const database = process.env.RBC_GO_TEST_DATABASE_URL;
test(
  "package reservations allocate rooms and seats once under concurrent requests",
  { skip: !database },
  async () => {
    assert.match(new URL(database!).pathname, /_test$/);
    process.env.DATABASE_URL = database;
    const sql = getDb(),
      customer = randomUUID(),
      flight = randomUUID(),
      unidentifiedFlight = randomUUID(),
      hotel = randomUUID(),
      destination = randomUUID();
    const q = {
      service: "bundle",
      from: "Bangkok",
      to: destination,
      start: "2099-01-12",
      end: "2099-01-15",
      guests: 3,
    };
    try {
      await sql`insert into rbc_go.accounts(id,email,display_name) values(${customer},${customer + "@example.test"},'Travel test')`;
      await sql`insert into rbc_go.travel_inventory(id,airline,kind,title,origin,destination,starts_on,ends_on,capacity,available,price_satang,package_satang) values
 (${flight},'EZY Airlines','flight','Test flight','Bangkok',${destination},${q.start},${q.start},1,3,10000,10000),
 (${unidentifiedFlight},null,'flight','Unverified flight','Bangkok',${destination},${q.start},${q.start},1,3,10000,10000),
 (${hotel},null,'hotel','Test room','',${destination},${q.start},${q.end},2,2,20000,17000)`;
      assert.equal((await findTravelOffers(q)).length, 2);
      assert.equal(
        await reserveTrip(
          customer,
          randomUUID(),
          q,
          unidentifiedFlight,
          hotel,
          64000,
        ),
        false,
      );
      assert.equal(
        await reserveTrip(customer, randomUUID(), q, flight, hotel, 1),
        false,
      );
      const ids = [randomUUID(), randomUUID()];
      const results = await Promise.all(
        ids.map((id) => reserveTrip(customer, id, q, flight, hotel, 64000)),
      );
      assert.equal(results.filter(Boolean).length, 1);
      assert.equal(
        await reserveTrip(
          customer,
          ids[results.indexOf(true)],
          q,
          flight,
          hotel,
          64000,
        ),
        true,
      );
      assert.equal((await findTravelOffers(q)).length, 0);
      const [booking] =
        await sql`select rooms,total_satang::int,separate_satang::int from rbc_go.travel_reservations where customer_id=${customer}`;
      assert.equal(booking.rooms, 2);
      assert.equal(booking.total_satang, 64000);
      assert.equal(booking.separate_satang, 70000);
    } finally {
      await sql`delete from rbc_go.travel_reservations where customer_id=${customer}`;
      await sql`delete from rbc_go.travel_inventory where id in (${flight},${hotel},${unidentifiedFlight})`;
      await sql`delete from rbc_go.accounts where id=${customer}`;
      await sql.end();
    }
  },
);

test("boat charters can return to the same pier and stay outside inventory booking", () => {
  const trip = {
    service: "boat",
    from: "Patong",
    to: "Patong",
    start: "2099-06-20",
    end: "",
    guests: 8,
  };
  assert.equal(validCharterTrip(trip), true);
  assert.equal(validTrip(trip), false);
  assert.equal(validCharterTrip({ ...trip, guests: 0 }), false);
  assert.equal(validCharterTrip({ ...trip, start: "2099-02-30" }), false);
  assert.equal(validCharterTrip({ ...trip, service: "jet" }), false);
  assert.equal(
    validCharterTrip({ ...trip, service: "jet", to: "Phuket" }),
    true,
  );
});
