import { updateJet } from "./jet-actions";
import Link from "next/link";
import { currentAccount } from "@/lib/server/auth";
import { findTravelOffers, validTrip } from "@/lib/server/travel-inventory";
import { TravelSelection } from "./selection";
import { randomUUID } from "node:crypto";

export default async function TravelResults({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params,
    input = await searchParams;
  const read = (key: string) =>
    typeof input[key] === "string" ? input[key].trim() : "";
  const q = {
    service: read("service"),
    from: read("from"),
    to: read("to"),
    start: read("start"),
    end: read("end"),
    guests: Number(read("guests")),
  };
  const l = (en: string, th: string) => (locale === "th" ? th : en);
  const editUrl =
    "/" +
    locale +
    "?" +
    new URLSearchParams({ ...q, guests: String(q.guests) }) +
    "#travel-booking";
  if (q.service === "jet" && validTrip({ ...q, service: "flight" })) {
    const customer = process.env.DATABASE_URL ? await currentAccount() : null;
    const back =
      "/" +
      locale +
      "/travel?" +
      new URLSearchParams({ ...q, guests: String(q.guests) });
    return (
      <section className="mx-auto max-w-3xl space-y-5 px-5 py-12">
        <Link href={editUrl} className="underline">
          {l("Change route", "เปลี่ยนเส้นทาง")}
        </Link>
        <h1 className="font-serif text-4xl">
          {l("Private jet quotation", "ขอใบเสนอราคาเครื่องบินส่วนตัว")}
        </h1>
        <p>
          {q.from} → {q.to} · {q.start} · {q.guests} {l("guests", "คน")}
        </p>
        <p>
          {l(
            "RBC GO checks aircraft availability and sends an offer to My bookings for your approval.",
            "ทีม RBC GO จะตรวจเครื่องว่างและส่งใบเสนอราคาไปที่การจองของฉันให้คุณพิจารณา",
          )}
        </p>
        {customer ? (
          <form action={updateJet} className="grid gap-4">
            {Object.entries({
              ...q,
              id: randomUUID(),
              locale,
              operation: "request",
            }).map(([k, v]) => (
              <input key={k} type="hidden" name={k} value={v} />
            ))}
            <label>
              {l("Contact email", "อีเมลติดต่อ")}
              <input
                className="block w-full rounded border p-2"
                name="contact"
                type="email"
                required
                maxLength={254}
                defaultValue={customer.email ?? ""}
              />
            </label>
            <label>
              {l(
                "Preferred time and special requests",
                "เวลาที่ต้องการและคำขอพิเศษ",
              )}
              <textarea
                className="block w-full rounded border p-2"
                name="details"
                maxLength={1000}
              />
            </label>
            <button className="rounded bg-primary p-3 text-primary-foreground">
              {l("Send quote request", "ส่งคำขอใบเสนอราคา")}
            </button>
          </form>
        ) : (
          <Link
            className="inline-block rounded bg-primary p-3 text-primary-foreground"
            href={`/${locale}/email?next=${encodeURIComponent(back)}`}
          >
            {l("Sign in to request a quote", "เข้าสู่ระบบเพื่อขอใบเสนอราคา")}
          </Link>
        )}
      </section>
    );
  }
  const valid = validTrip(q);
  const [offers, customer] = await Promise.all([
    findTravelOffers(q),
    process.env.DATABASE_URL ? currentAccount() : null,
  ]);
  const available =
    (q.service === "hotel" || offers.some((o) => o.kind === "flight")) &&
    (q.service === "flight" || offers.some((o) => o.kind === "hotel"));
  const title =
    q.service === "hotel"
      ? l("Stays", "ที่พัก")
      : q.service === "flight"
        ? l("EZY Airline flights", "เที่ยวบิน EZY Airline")
        : l("Flight + stay packages", "แพ็กเกจเที่ยวบิน + ที่พัก");
  const query = new URLSearchParams({
    ...q,
    guests: String(q.guests),
  }).toString();
  return (
    <main className="mx-auto min-h-[65vh] max-w-5xl space-y-6 px-5 py-10">
      <Link className="text-sm underline" href={editUrl}>
        {l("Change search", "เปลี่ยนการค้นหา")}
      </Link>
      <header className="border-b pb-5">
        <h1 className="font-serif text-4xl">{title}</h1>
        {valid && (
          <p className="mt-2">
            {q.service !== "hotel" && q.from + " → "}
            {q.to} · {q.start}
            {q.service !== "flight" && " — " + q.end} · {q.guests}{" "}
            {l("guests", "คน")}
          </p>
        )}
      </header>
      {!valid ? (
        <p>
          {l(
            "Check your route, dates and guest count.",
            "กรุณาตรวจสอบเส้นทาง วันที่ และจำนวนผู้เดินทาง",
          )}
        </p>
      ) : !available ? (
        <div className="rounded-xl border bg-card p-6">
          <h2 className="text-xl font-semibold">
            {l(
              "No availability for this search",
              "ยังไม่มีรายการว่างตามการค้นหานี้",
            )}
          </h2>
          <p className="mt-2">
            {l(
              "Try a different city or travel date.",
              "ลองเปลี่ยนเมืองหรือวันที่เดินทาง",
            )}
          </p>
        </div>
      ) : (
        <TravelSelection
          key={query + read("flightId") + read("hotelId")}
          initialFlight={read("flightId")}
          initialHotel={read("hotelId")}
          offers={offers}
          q={q}
          signedIn={!!customer}
          requestId={randomUUID()}
          returnTo={`/${locale}/travel?${query}`}
        />
      )}
    </main>
  );
}
