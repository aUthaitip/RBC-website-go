"use server";
import { airportCity } from "@/lib/ezy-flights";
import { decidePartnerBooking } from "@/lib/server/partner-bookings";
import { dispatchNotifications } from "@/lib/server/dispatch-notifications";
import { currentStaff } from "@/lib/server/staff-auth";
import { getDb } from "@/lib/server/db";
import { revalidatePath } from "next/cache";

export async function publishTravel(data: FormData) {
  const staff = await currentStaff();
  if (staff?.role !== "admin") throw new Error("Staff administrator required");
  const read = (key: string) => String(data.get(key) ?? "").trim();
  const kind = read("kind"),
    title = read("title"),
    destination = airportCity(read("destination")),
    start = read("start");
  const flight = kind === "flight",
    origin = flight ? airportCity(read("origin")) : "",
    end = flight ? start : read("end");
  const amount = (key: string) => Math.round(Number(read(key)) * 100);
  const price = amount("price"),
    rate = flight || !read("rate") ? price : amount("rate");
  const available = Number(read("units")),
    capacity = flight ? 1 : Number(read("capacity"));
  if (
    !["flight", "hotel"].includes(kind) ||
    !title ||
    title.length > 150 ||
    !destination ||
    destination.length > 80 ||
    origin.length > 80 ||
    (flight &&
      (!origin || origin.toLowerCase() === destination.toLowerCase())) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(start) ||
    (!flight && end <= start) ||
    ![available, capacity, price, rate].every(Number.isSafeInteger) ||
    available < 1 ||
    available > 100000 ||
    capacity < 1 ||
    capacity > 20 ||
    rate < 1 ||
    price > 10000000000 ||
    rate > price
  )
    throw new Error("Check inventory details");
  const sql = getDb();
  await sql`insert into rbc_go.travel_inventory(airline,kind,title,origin,destination,starts_on,ends_on,capacity,available,price_satang,package_satang) values(${flight ? "EZY Airlines" : null},${kind},${title},${origin},${destination},${start},${end},${capacity},${available},${price},${rate})`;
  revalidatePath("/[locale]/operations/travel", "page");
}

export async function quoteRental(form: FormData) {
  const staff = await currentStaff();
  if (staff?.role !== "admin") throw new Error("Staff administrator required");
  await decidePartnerBooking(
    staff.id,
    String(form.get("id")),
    form.get("decision") === "decline" ? "decline" : "quote",
    String(form.get("price") ?? ""),
    true,
  );
  dispatchNotifications();
  revalidatePath("/[locale]/operations/travel", "page");
}

export async function confirmEzyFlight(data: FormData) {
  if ((await currentStaff())?.role !== "admin")
    throw new Error("Staff administrator required");
  const id = String(data.get("id") ?? "");
  await getDb()`update rbc_go.travel_inventory set airline='EZY Airlines'
    where id=${id} and kind='flight' and airline is null`;
  revalidatePath("/[locale]/operations/travel", "page");
}
