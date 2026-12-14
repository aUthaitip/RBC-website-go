import { ezyAirports } from "@/lib/ezy-flights";
import { createTranslator } from "@/lib/i18n";
import { services } from "@/lib/service-menu";
import { StaffSubmit } from "@/components/operations/submit-button";
import { CharterRequests } from "@/components/booking/charter-requests";
import { getDb } from "@/lib/server/db";
import { currentStaff } from "@/lib/server/staff-auth";
import { travelBookings } from "@/lib/server/travel-inventory";
import { confirmEzyFlight, publishTravel, quoteRental } from "./actions";
export default async function TravelOperations({
  params,
  searchParams,
}: {
  searchParams: Promise<{ service?: string }>;
  params: Promise<{ locale: string }>;
}) {
  const staff = await currentStaff();
  if (!staff) return null;
  const { locale } = await params;
  const t = createTranslator(locale);
  const { service } = await searchParams;
  const view = services.find(
    (s) =>
      s.id === service &&
      ["boat", "jet", "hotel", "bundle", "flight"].includes(s.id),
  );
  const charterService =
    view?.id === "jet" || view?.id === "boat" ? view.id : undefined;
  const kindFilter =
    view?.id === "hotel" || view?.id === "flight" ? view.id : null;
  const sql = getDb();
  const [offers, bookings, rentals] = await Promise.all([
    charterService
      ? []
      : sql`select id,airline,origin,kind,title,destination,starts_on::text,available from rbc_go.travel_inventory where (${kindFilter}::text is null or kind=${kindFilter}) order by starts_on desc limit 100`,
    charterService ? [] : travelBookings(undefined, view?.id),
    !view && staff.role === "admin"
      ? sql`select b.id,l.title,b.starts_at,b.ends_at,b.traveler_snapshot->>'guests' as guests from rbc_go.bookings b join rbc_go.listings l on l.id=b.listing_id where b.status='requested' order by b.starts_at limit 100`
      : [],
  ]);
  return (
    <main className="ops-page ops-travel-page">
      <header className="ops-hero ops-travel">
        <h1 className="text-3xl font-bold">
          {view
            ? view[locale === "th" ? "th" : locale === "zh" ? "zh" : "en"]
            : t("Travel inventory and requests")}
        </h1>
      </header>
      <datalist id="ezy-airports">
        {ezyAirports.map((airport) => (
          <option key={airport.code} value={airport.en}>
            {airport[locale === "th" ? "th" : locale === "zh" ? "zh" : "en"]} (
            {airport.code})
          </option>
        ))}
      </datalist>
      {!charterService &&
        staff.role === "admin" &&
        (["flight", "hotel"] as const)
          .filter((kind) => !kindFilter || kindFilter === kind)
          .map((kind) => (
            <details
              open={
                kindFilter === kind ||
                (view?.id === "bundle" && kind === "hotel")
              }
              key={kind}
              className="ops-panel"
            >
              <summary className="cursor-pointer font-semibold">
                {t(
                  kind === "flight"
                    ? "Add EZY Airlines departure"
                    : "Add stay allotment",
                )}
              </summary>
              <form
                action={publishTravel}
                className="mt-4 grid gap-4 sm:grid-cols-2"
              >
                <input type="hidden" name="kind" value={kind} />
                {[
                  [
                    "title",
                    kind === "flight"
                      ? "Flight number & departure time (Bangkok time)"
                      : "Stay & room type",
                    "text",
                  ],
                  ...(kind === "flight"
                    ? [["origin", "Departure city", "text"]]
                    : []),
                  ["destination", "Destination city", "text"],
                  [
                    "start",
                    kind === "flight" ? "Departure date" : "Check-in",
                    "date",
                  ],
                  ...(kind === "hotel"
                    ? [
                        ["end", "Check-out", "date"],
                        ["capacity", "Guests per room", "number"],
                      ]
                    : []),
                  [
                    "units",
                    kind === "flight" ? "Seats allotted" : "Rooms allotted",
                    "number",
                  ],
                  [
                    "price",
                    kind === "flight"
                      ? "THB per seat"
                      : "THB per room for entire stay",
                    "number",
                  ],
                  ...(kind === "hotel"
                    ? [
                        [
                          "rate",
                          "Package THB per room for entire stay (optional)",
                          "number",
                        ],
                      ]
                    : []),
                ].map(([key, label, type]) => (
                  <label className="grid gap-1 text-sm" key={key}>
                    {t(label)}
                    <input
                      className="rounded border p-2"
                      list={
                        kind === "flight" &&
                        ["origin", "destination"].includes(key)
                          ? "ezy-airports"
                          : undefined
                      }
                      name={key}
                      type={type}
                      required={key !== "rate"}
                      step={
                        ["price", "rate"].includes(key) ? "0.01" : undefined
                      }
                      min={
                        type === "number"
                          ? ["price", "rate"].includes(key)
                            ? 0.01
                            : 1
                          : undefined
                      }
                    />
                  </label>
                ))}
                <StaffSubmit>{t("Publish allotment")}</StaffSubmit>
              </form>
            </details>
          ))}
      {!charterService && (
        <>
          <section className="ops-panel">
            <h2 className="text-xl font-bold">{t("Published inventory")}</h2>
            {!offers.length && (
              <p className="ops-note">{t("No inventory published yet.")}</p>
            )}
            {offers.map((o) => (
              <div className="border-b py-2" key={o.id}>
                {o.title} · {o.origin && o.origin + " → "}
                {o.destination} · {o.starts_on} · {o.available} {t("remaining")}
                {o.kind === "flight" &&
                  !o.airline &&
                  staff.role === "admin" && (
                    <form action={confirmEzyFlight}>
                      <input type="hidden" name="id" value={o.id} />
                      <StaffSubmit>
                        {t("Confirm this is an EZY Airlines allotment")}
                      </StaffSubmit>
                    </form>
                  )}
              </div>
            ))}
          </section>
          <section className="ops-panel">
            <h2 className="text-xl font-bold">{t("Reservations")}</h2>
            {!bookings.length && (
              <p className="ops-note">{t("No reservations yet.")}</p>
            )}
            {bookings.map((b) => (
              <p key={b.id} className="border-b py-2">
                {b.display_name} · {b.id} ·{" "}
                {[b.flight, b.hotel].filter(Boolean).join(" + ")} · {b.start} ·{" "}
                {b.guests} {t("guests")} · THB {Number(b.total_satang) / 100}
              </p>
            ))}
          </section>
        </>
      )}
      {rentals.length > 0 && (
        <section className="ops-panel">
          <h2 className="text-xl font-bold">{t("Rental requests")}</h2>
          {rentals.map((r) => (
            <form
              key={r.id}
              action={quoteRental}
              className="my-3 grid gap-2 rounded border p-4"
            >
              <strong>
                {r.title} · {r.guests} {t("guests")}
              </strong>
              <p>
                {r.starts_at.toLocaleString(locale, {
                  timeZone: "Asia/Bangkok",
                })}{" "}
                —{" "}
                {r.ends_at.toLocaleString(locale, {
                  timeZone: "Asia/Bangkok",
                })}
              </p>
              <input type="hidden" name="id" value={r.id} />
              <label>
                {t("Rental quote (THB)")}
                <input
                  type="number"
                  name="price"
                  step=".01"
                  min="1"
                  required
                  className="ml-2 rounded border p-2"
                />
              </label>
              <div className="flex gap-4">
                <StaffSubmit name="decision" value="quote">
                  {t("Send quote")}
                </StaffSubmit>
                <StaffSubmit
                  className="staff-action-secondary"
                  name="decision"
                  value="decline"
                  formNoValidate
                >
                  {t("Decline")}
                </StaffSubmit>
              </div>
            </form>
          ))}
        </section>
      )}
      {(!view || charterService) && (
        <section className="ops-panel">
          <h2 className="text-xl font-bold">{t("Charter quote requests")}</h2>
          <CharterRequests locale={locale} service={charterService} />
        </section>
      )}
    </main>
  );
}
