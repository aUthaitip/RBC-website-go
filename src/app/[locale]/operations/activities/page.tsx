import { cruiseForTitle, riverCruises } from "@/lib/river-cruises";
import { DepartureForm } from "@/components/operations/departure-form";
import { createTranslator } from "@/lib/i18n";
import { PhotoPicker } from "@/components/operations/photo-picker";
import { Anchor, Ticket, Ship, MapPin } from "lucide-react";
import { StaffSubmit } from "@/components/operations/submit-button";
import { CruiseProfileForm } from "@/components/operations/cruise-profile-form";
import {
  cruisePhotoUrl,
  cruiseProfiles,
} from "@/lib/server/river-cruise-profiles";
import { readRiverPhoto } from "@/lib/server/river-photo";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currentStaff } from "@/lib/server/staff-auth";
import { getDb } from "@/lib/server/db";
import { riverDepartures, riverTickets } from "@/lib/server/river-tickets";

async function admin() {
  if ((await currentStaff())?.role !== "admin") notFound();
}
async function saveCruise(_previous: string, form: FormData) {
  "use server";
  await admin();
  const id = String(form.get("cruiseId") ?? "");
  if (!riverCruises.some((cruise) => cruise.id === id)) notFound();
  const description = String(form.get("description") ?? "").trim();
  const fare = String(form.get("basePrice") ?? "").trim();
  const price = fare ? Math.round(Number(fare) * 100) : null;
  if (
    description.length > 3000 ||
    (fare &&
      (!/^\d+(?:\.\d{1,2})?$/.test(fare) ||
        price === null ||
        price < 1 ||
        price > 100000000))
  )
    return "Check the cruise description and standard fare.";
  const photo = await readRiverPhoto(form.get("photo"));
  if (typeof photo === "string") return photo;
  const revision = Number(form.get("revision"));
  if (!Number.isSafeInteger(revision) || revision < 0)
    return "Reload the page to edit the latest cruise details.";
  const [saved] =
    await getDb()`update rbc_go.river_cruise_profiles set description=${description},
    base_price_satang=${price}, photo=case when ${photo}::bytea is not null then ${photo}::bytea when ${form.has("removePhoto")} then null else photo end,
    revision=revision+1 where cruise_id=${id} and revision=${revision} returning revision`;
  if (!saved) return "Reload the page to edit the latest cruise details.";
  revalidatePath("/[locale]/activities", "page");
  revalidatePath("/[locale]/operations/activities", "page");
  return "Cruise details saved.";
}
async function publish(_previous: string, form: FormData) {
  "use server";
  await admin();
  const read = (key: string) => String(form.get(key) ?? "").trim();
  const enteredTitle = read("title");
  const cruise = cruiseForTitle(enteredTitle);
  const title = cruise?.name ?? enteredTitle,
    pier = read("pier"),
    instructions = read("instructions"),
    time = read("time");
  const seats = Number(read("seats"));
  const fare = read("price");
  let price = Math.round(Number(fare) * 100);
  if (!fare && cruise) {
    const [profile] =
      await getDb()`select base_price_satang from rbc_go.river_cruise_profiles where cruise_id=${cruise.id}`;
    price = profile?.base_price_satang ?? 0;
  }
  if (!fare && !price)
    return "Enter a departure fare or set the standard fare first.";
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
  const photo = await readRiverPhoto(form.get("photo"));
  if (typeof photo === "string") return photo;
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
  const [{ locale }, departures, tickets, profiles] = await Promise.all([
    params,
    riverDepartures(),
    riverTickets(),
    cruiseProfiles(),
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
      <section className="ops-panel space-y-3">
        <h2 className="text-xl font-bold">{t("Cruise profiles")}</h2>
        {riverCruises.map((cruise) => {
          const profile = profiles.find((row) => row.cruise_id === cruise.id);
          return (
            profile && (
              <CruiseProfileForm
                key={cruise.id}
                name={cruise.name}
                locale={locale}
                profile={profile}
                photoUrl={cruisePhotoUrl(profile)}
                save={saveCruise}
              />
            )
          );
        })}
      </section>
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
              <input
                name="title"
                list="river-cruise-names"
                required
                maxLength={150}
              />
              <datalist id="river-cruise-names">
                {riverCruises.map((cruise) => (
                  <option key={cruise.id} value={cruise.name} />
                ))}
              </datalist>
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
                placeholder={t("Use the standard fare")}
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
