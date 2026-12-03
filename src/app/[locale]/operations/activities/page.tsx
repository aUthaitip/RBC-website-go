import { DepartureForm } from "@/components/operations/departure-form";
import { createTranslator } from "@/lib/i18n";
import { PhotoPicker } from "@/components/operations/photo-picker";
import { Anchor, Ticket, Ship, MapPin } from "lucide-react";
import { StaffSubmit } from "@/components/operations/submit-button";
import sharp from "sharp";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currentStaff } from "@/lib/server/staff-auth";
import { getDb } from "@/lib/server/db";
import { riverDepartures, riverTickets } from "@/lib/server/river-tickets";

async function admin() {
  if ((await currentStaff())?.role !== "admin") notFound();
}
async function publish(_previous: string, form: FormData) {
  "use server";
  await admin();
  const read = (key: string) => String(form.get(key) ?? "").trim();
  const title = read("title"),
    pier = read("pier"),
    instructions = read("instructions"),
    time = read("time");
  const seats = Number(read("seats")),
    price = Math.round(Number(read("price")) * 100);
  if (
    !title ||
    title.length > 150 ||
    !pier ||
    pier.length > 200 ||
    instructions.length > 2000 ||
    !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(time) ||
    !(Date.parse(time + "+07:00") > Date.now()) ||
    !Number.isInteger(seats) ||
    seats < 1 ||
    seats > 10000 ||
    !Number.isSafeInteger(price) ||
    price < 1 ||
    price > 100000000
  )
    return "Check the departure time, price and ticket quantity.";
  const end = read("end"),
    cancellation = read("cancellation"),
    ages = read("ages");
  const childPrice = read("childPrice")
    ? Math.round(Number(read("childPrice")) * 100)
    : null;
  if (
    !(Date.parse(end + "+07:00") > Date.parse(time + "+07:00")) ||
    !cancellation ||
    cancellation.length > 1000 ||
    (childPrice !== null &&
      (!Number.isSafeInteger(childPrice) ||
        childPrice < 0 ||
        childPrice > 100000000)) ||
    Boolean(ages) !== (childPrice !== null) ||
    ages.length > 80
  )
    return "Check arrival, cancellation terms and child fare.";
  const file = form.get("photo");
  let photo: Buffer | null = null;
  if (file instanceof File && file.size) {
    if (file.size > 5 * 1024 * 1024) return "Choose a photo up to 5 MB.";
    try {
      photo = await sharp(Buffer.from(await file.arrayBuffer()), {
        limitInputPixels: 40000000,
      })
        .resize({ width: 1200, withoutEnlargement: true })
        .webp({ quality: 83 })
        .toBuffer();
    } catch {
      return "Choose a valid JPG, PNG or WebP photo.";
    }
  }
  await getDb()`insert into rbc_go.river_departures(title,pier,instructions,departs_at,price_satang,available,ends_at,cancellation,child_price_satang,child_ages,boat_photo)
    values(${title},${pier},${instructions},${time + "+07:00"},${price},${seats},${end + "+07:00"},${cancellation},${childPrice},${ages || null},${photo})`;
  revalidatePath("/[locale]/operations/activities", "page");
  revalidatePath("/[locale]/activities", "page");
  return "Departure published.";
}
async function collect(form: FormData) {
  "use server";
  await admin();
  await getDb()`update rbc_go.river_tickets set collected_at=now() where id=${String(form.get("id"))} and collected_at is null`;
  revalidatePath("/[locale]/operations/activities", "page");
  revalidatePath("/[locale]/account/[tab]", "page");
}
export default async function RiverAdmin({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  await admin();
  const [{ locale }, departures, tickets] = await Promise.all([
    params,
    riverDepartures(),
    riverTickets(),
  ]);
  const t = createTranslator(locale);
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Bangkok",
  });
  const money = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "THB",
  });
  const departureTime = (value: string) =>
    date.format(new Date(value.replace(" ", "T") + "+07:00"));
  return (
    <main className="ops-page">
      <header className="ops-hero ops-river">
        <h1>{t("Chao Phraya river tickets")}</h1>
        <p>{t("Schedule departures and track payments at the pier.")}</p>
      </header>
      <DepartureForm action={publish} locale={locale}>
        <div className="ops-toolbar">
          <h2>{t("Add a departure")}</h2>
        </div>
        <fieldset>
          <legend>
            <MapPin />
            {t("Route and schedule")}
          </legend>
          <div className="ops-fields">
            <label>
              {t("Boat or service name")}
              <input name="title" required maxLength={150} />
            </label>
            <label>
              {t("Boarding pier")}
              <input name="pier" required maxLength={200} />
            </label>
            <label>
              {t("Departure (Bangkok time)")}
              <input type="datetime-local" name="time" required />
            </label>
            <label>
              {t("Arrival (Bangkok time)")}
              <input type="datetime-local" name="end" required />
            </label>
          </div>
        </fieldset>
        <fieldset>
          <legend>
            <Ticket />
            {t("Fares and availability")}
          </legend>
          <div className="ops-fields">
            <label>
              {t("Price per ticket (THB)")}
              <input
                name="price"
                type="number"
                min=".01"
                max="1000000"
                step=".01"
                required
              />
            </label>
            <label>
              {t("Tickets available")}
              <input name="seats" type="number" min="1" max="10000" required />
            </label>
            <label>
              {t("Child fare (THB, optional)")}
              <input
                name="childPrice"
                type="number"
                min="0"
                max="1000000"
                step=".01"
              />
            </label>
            <label>
              {t("Eligible ages for child fare")}
              <input name="ages" maxLength={80} />
            </label>
          </div>
        </fieldset>
        <fieldset>
          <legend>
            <Anchor />
            {t("Passenger information")}
          </legend>
          <div className="ops-fields">
            <label>
              {t("Cancellation terms")}
              <textarea name="cancellation" required maxLength={1000} />
            </label>
            <label>
              {t("Boarding instructions")}
              <textarea name="instructions" maxLength={2000} />
            </label>
            <label>
              {t("Boat photograph (up to 5 MB)")}
              <PhotoPicker locale={locale} name="photo" />
            </label>
          </div>
        </fieldset>
        <footer>
          <StaffSubmit>{t("Publish departure")}</StaffSubmit>
        </footer>
      </DepartureForm>
      <section className="ops-panel">
        <div className="ops-toolbar">
          <h2>
            {t("Available departures")} <small>{departures.length}</small>
          </h2>
        </div>
        {!departures.length && (
          <p className="ops-note">
            <Ship size={19} />
            {t("No upcoming departures with tickets available.")}
          </p>
        )}
        {departures.map((d) => (
          <div className="ops-row" key={d.id}>
            <strong>{d.title}</strong>
            <span>
              {d.pier} · {departureTime(d.departure)} · {t("Tickets available")}{" "}
              {d.available}
            </span>
          </div>
        ))}
      </section>
      <section className="ops-panel">
        <div className="ops-toolbar">
          <h2>
            {t("Ticket reservations")} <small>{tickets.length}</small>
          </h2>
        </div>
        {!tickets.length && (
          <p className="ops-note">
            <Ticket size={19} />
            {t("No ticket reservations yet.")}
          </p>
        )}
        {tickets.map((row) => (
          <form action={collect} key={row.id} className="ops-row">
            <strong>{row.title}</strong>
            <span>
              {departureTime(row.departure)} · {t("Tickets")}: {row.quantity}{" "}
              {row.children > 0 && `(${t("Children")}: ${row.children})`} ·{" "}
              {money.format(Number(row.total_satang) / 100)}
            </span>
            <span>{row.id}</span>
            <input type="hidden" name="id" value={row.id} />
            {row.collected_at ? (
              <strong>{t("Payment collected")}</strong>
            ) : (
              <StaffSubmit>
                {t("Confirm payment collected at pier")}
              </StaffSubmit>
            )}
          </form>
        ))}
      </section>
    </main>
  );
}
