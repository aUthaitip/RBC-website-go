"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { tripPrice, type TravelQuery, type TravelOffer } from "@/lib/travel";
import { useRBC } from "@/components/rbc/provider";
import { bookTravel } from "./actions";
export function TravelSelection({
  offers,
  q,
  signedIn,
  requestId,
  returnTo,
  initialFlight,
  initialHotel,
}: {
  offers: TravelOffer[];
  q: TravelQuery;
  signedIn: boolean;
  requestId: string;
  returnTo: string;
  initialFlight: string;
  initialHotel: string;
}) {
  const { locale, href, amount } = useRBC();
  const l = (en: string, th: string) => (locale === "th" ? th : en);
  const [flightId, setFlight] = useState(
    offers.find((o) => o.kind === "flight" && o.id === initialFlight)?.id ??
      offers.find((o) => o.kind === "flight")?.id ??
      "",
  );
  const [hotelId, setHotel] = useState(
    offers.find((o) => o.kind === "hotel" && o.id === initialHotel)?.id ??
      offers.find((o) => o.kind === "hotel")?.id ??
      "",
  );
  const [confirmed, setConfirmed] = useState(false),
    [error, setError] = useState(false),
    [pending, start] = useTransition();
  const [sort, setSort] = useState("price");
  const flight = offers.find((o) => o.id === flightId);
  const hotel = offers.find((o) => o.id === hotelId);
  const price = tripPrice(flight, hotel, q.guests);
  const money = (satang: number) => amount(satang / 100);
  if (confirmed)
    return (
      <section role="status" className="rounded-xl border p-6">
        <h2 className="text-2xl font-bold">
          {l("Reservation confirmed", "ยืนยันการจองแล้ว")}
        </h2>
        <p className="my-3">
          {l("Booking reference", "รหัสการจอง")} · {requestId}
        </p>
        <Link className="underline" href={href("account/bookings")}>
          {l("My bookings", "การจองของฉัน")}
        </Link>
      </section>
    );
  return (
    <div className="grid gap-6 md:grid-cols-[1.5fr_1fr]">
      <div className="space-y-6">
        <label className="flex items-center gap-3 text-sm">
          {l("Sort results", "เรียงผลการค้นหา")}
          <select
            className="rounded border p-2"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="price">{l("Lowest price", "ราคาต่ำสุด")}</option>
            <option value="name">{l("Name", "ชื่อรายการ")}</option>
          </select>
        </label>
        {(["flight", "hotel"] as const).map((kind) => {
          const items = offers
            .filter((o) => o.kind === kind)
            .sort((a, b) =>
              sort === "name"
                ? a.title.localeCompare(b.title, locale)
                : Number(a.price_satang) - Number(b.price_satang),
            );
          if (!items.length) return null;
          return (
            <fieldset key={kind} disabled={pending}>
              <legend className="mb-3 text-xl font-semibold">
                {kind === "flight"
                  ? l(
                      "Select your EZY Airline flight",
                      "เลือกเที่ยวบิน EZY Airline",
                    )
                  : l("Select your stay and room", "เลือกที่พักและห้องพัก")}
              </legend>
              {items.map((o) => (
                <label
                  key={o.id}
                  className="motion-safe:transition-colors motion-safe:duration-200 mb-2 flex cursor-pointer items-center gap-3 rounded-xl border p-4 has-[:checked]:border-navy has-[:checked]:bg-secondary"
                >
                  <input
                    type="radio"
                    name={kind}
                    checked={(kind === "flight" ? flightId : hotelId) === o.id}
                    onChange={() => {
                      (kind === "flight" ? setFlight : setHotel)(o.id);
                      setError(false);
                    }}
                  />
                  <span>
                    <strong>{o.title}</strong>
                    <br />
                    {money(Number(o.price_satang))} ·{" "}
                    {kind === "flight"
                      ? l("per seat", "ต่อที่นั่ง")
                      : l("per room for the stay", "ต่อห้องตลอดการเข้าพัก")}
                  </span>
                </label>
              ))}
            </fieldset>
          );
        })}
      </div>
      <aside className="space-y-4 self-start rounded-xl border border-navy/10 bg-[#f7f7f2] p-6 md:sticky md:top-32">
        <h2 className="text-xl font-bold">
          {l("Review your booking", "ตรวจสอบการจอง")}
        </h2>
        <div className="space-y-2 border-b pb-4">
          {flight && (
            <p>
              <strong>{flight.title}</strong>
              <br />
              {q.from} → {q.to} · {q.start}
            </p>
          )}
          {hotel && (
            <p>
              <strong>{hotel.title}</strong>
              <br />
              {q.start} — {q.end}
            </p>
          )}
        </div>
        <p>
          {q.guests} {l("guests", "คน")}
          {price.rooms > 0 && " · " + price.rooms + " " + l("rooms", "ห้อง")}
        </p>
        {q.service === "bundle" && (
          <>
            <p>
              {l("Booked separately", "ราคาจองแยก")} · {money(price.separate)}
            </p>
            <p>
              {l("Package savings", "ส่วนลดแพ็กเกจ")} ·{" "}
              {money(price.separate - price.total)}
            </p>
          </>
        )}
        <p className="border-t pt-3 font-bold">
          {l("Total", "ยอดรวม")} · {money(price.total)}
        </p>
        <p className="text-sm">
          {l(
            "This reserves your places. Payment and supplier ticket or voucher issuance are handled separately.",
            "ระบบจะกันที่นั่งหรือห้องพักให้ การชำระเงินและออกตั๋วหรือใบยืนยันจากผู้ให้บริการเป็นขั้นตอนแยก",
          )}
        </p>
        {signedIn ? (
          <button
            disabled={pending}
            className="rounded-lg bg-primary px-4 py-3 text-primary-foreground"
            onClick={() =>
              start(async () => {
                try {
                  const ok = await bookTravel(
                    q,
                    requestId,
                    flightId,
                    hotelId,
                    price.total,
                  );
                  setConfirmed(ok);
                  setError(!ok);
                } catch {
                  setError(true);
                }
              })
            }
          >
            {pending
              ? l("Reserving…", "กำลังจอง…")
              : l("Confirm reservation", "ยืนยันการจอง")}
          </button>
        ) : (
          <Link
            className="inline-block rounded-lg bg-primary px-4 py-3 text-primary-foreground"
            href={href(
              "email?next=" +
                encodeURIComponent(
                  returnTo + "&flightId=" + flightId + "&hotelId=" + hotelId,
                ),
            )}
          >
            {l("Sign in to reserve", "เข้าสู่ระบบเพื่อจอง")}
          </Link>
        )}
        {error && (
          <p role="alert">
            {l(
              "Reservation could not be confirmed. Check My bookings before searching again.",
              "ยืนยันการจองไม่สำเร็จ กรุณาตรวจการจองของฉันก่อนค้นหาอีกครั้ง",
            )}
          </p>
        )}
      </aside>
    </div>
  );
}
