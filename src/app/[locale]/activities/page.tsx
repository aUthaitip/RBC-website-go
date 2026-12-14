import Image from "next/image";
import Link from "next/link";
import { cruiseForTitle, riverCruises } from "@/lib/river-cruises";
import { ArrowLeft, ArrowRight, MapPin, Ship } from "lucide-react";
import { randomUUID } from "node:crypto";
import { currentAccount } from "@/lib/server/auth";
import {
  riverDepartures,
  riverTickets,
  type RiverDeparture,
} from "@/lib/server/river-tickets";
import {
  cruisePhotoUrl,
  cruiseProfiles,
  type CruiseProfile,
} from "@/lib/server/river-cruise-profiles";
import { RiverSelection } from "./selection";

export const dynamic = "force-dynamic";
export default async function Activities({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    cruise?: string;
    day?: string;
    departure?: string;
    qty?: string;
    children?: string;
    ref?: string;
    ticket?: string;
    step?: string;
    other?: string;
  }>;
}) {
  const [{ locale }, query, departures, account, profiles] = await Promise.all([
    params,
    searchParams,
    riverDepartures(),
    process.env.DATABASE_URL ? currentAccount() : null,
    cruiseProfiles(),
  ]);
  const l = (en: string, th: string, zh: string) =>
    locale === "th" ? th : locale === "zh" ? zh : en;
  const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
  const reviewRef =
    query.step === "review" &&
    typeof query.ref === "string" &&
    uuid.test(query.ref)
      ? query.ref
      : undefined;
  const ticketId = query.ticket ?? reviewRef;
  if (account && typeof ticketId === "string" && uuid.test(ticketId)) {
    const [ticket] = await riverTickets(account.id, ticketId);
    if (ticket)
      return (
        <main className="mx-auto grid min-h-[60vh] max-w-xl content-center gap-4 px-5 py-12">
          <Ship size={38} className="text-[#916c3c]" />
          <h1 className="font-serif text-4xl">
            {l("Booking confirmed", "จองตั๋วเรือสำเร็จ", "预订成功")}
          </h1>
          <div className="space-y-2 rounded-xl border p-5">
            <h2 className="text-xl font-bold">{ticket.title}</h2>
            <p>
              {ticket.departure} · {ticket.pier}
            </p>
            <p>
              {ticket.quantity} {l("tickets", "ใบ", "张票")} ·{" "}
              {l("Pay at the pier", "ชำระที่ท่าเรือ", "码头付款")}{" "}
              {new Intl.NumberFormat(locale, {
                style: "currency",
                currency: "THB",
              }).format(Number(ticket.total_satang) / 100)}
            </p>
            <p className="break-all text-sm">
              {l("Booking reference", "เลขที่การจอง", "预订编号")} · {ticket.id}
            </p>
          </div>
          <Link
            className="rounded-lg bg-navy p-3 text-center font-semibold text-white"
            href={`/${locale}/account/bookings#river-${ticket.id}`}
          >
            {l("View my ticket", "ดูตั๋วในการจองของฉัน", "查看我的船票")}
          </Link>
        </main>
      );
  }
  const returning = departures.find(
    (departure) => departure.id === query.departure,
  );
  const selectedCruise = query.cruise
    ? riverCruises.find((cruise) => cruise.id === query.cruise)
    : returning && cruiseForTitle(returning.title);
  const currentProfile = profiles.find(
    (row) => row.cruise_id === selectedCruise?.id,
  );
  const options = selectedCruise
    ? departures.filter(
        (departure) =>
          cruiseForTitle(departure.title)?.id === selectedCruise.id,
      )
    : departures;
  const base = `/${locale}/activities`;
  const other = query.other === "1" || (!!returning && !selectedCruise);
  const detail = !!selectedCruise || other || query.step === "review";
  const visible =
    other && !selectedCruise
      ? options.filter((d) => !cruiseForTitle(d.title))
      : options;
  const dateLabel = new Intl.DateTimeFormat(locale, {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  const days = [...new Set(visible.map((row) => row.departure.slice(0, 10)))];
  const cruising = l(
    "Chao Phraya river cruises",
    "ล่องเรือแม่น้ำเจ้าพระยา",
    "湄南河游船",
  );
  const cards: {
    name: string;
    href: string;
    departures: RiverDeparture[];
    profile?: CruiseProfile;
  }[] = riverCruises.map((cruise) => ({
    name: cruise.name,
    profile: profiles.find((row) => row.cruise_id === cruise.id),
    href: base + "?cruise=" + cruise.id,
    departures: departures.filter(
      (d) => cruiseForTitle(d.title)?.id === cruise.id,
    ),
  }));
  const extra = departures.filter((d) => !cruiseForTitle(d.title));
  if (extra.length)
    cards.push({
      name: l("Other departures", "รอบเรืออื่น ๆ", "其他班次"),
      href: base + "?other=1",
      departures: extra,
    });
  return (
    <main className="min-h-[65vh] bg-[#faf8f4] pb-16 text-navy">
      <header className="relative isolate flex min-h-48 flex-col justify-end overflow-hidden bg-navy px-[max(6vw,24px)] py-7 text-white md:min-h-60">
        <Image
          src={
            cruisePhotoUrl(currentProfile) ?? "/images/chao-phraya-dusk.webp"
          }
          unoptimized={!!currentProfile?.has_photo}
          alt=""
          fill
          sizes="100vw"
          priority
          className="absolute inset-0 -z-20 object-cover object-center"
        />
        <div className="absolute inset-0 -z-10 bg-linear-to-r from-navy/85 to-black/15" />
        {detail && (
          <Link
            className="mb-4 flex w-fit items-center gap-2 text-sm underline"
            href={base}
          >
            <ArrowLeft size={16} />
            {cruising}
          </Link>
        )}
        <p className="mb-2 flex items-center gap-2 text-sm">
          <MapPin size={15} />
          {l("Bangkok, Thailand", "กรุงเทพมหานคร", "曼谷")}
        </p>
        <h1 className="font-serif text-4xl leading-tight md:text-5xl">
          {selectedCruise?.name ?? cruising}
        </h1>
      </header>
      <section className="mx-auto grid max-w-6xl gap-5 px-5 pt-8 md:px-10">
        {!detail ? (
          <>
            <h2 className="font-serif text-3xl">
              {l("Choose your cruise", "เลือกเรือของคุณ", "选择游船")}
            </h2>
            {cards.map(({ name, href, departures: rows, profile }) => {
              const photo = rows.find((r) => r.has_photo);
              const image =
                cruisePhotoUrl(profile) ??
                (photo ? `/api/river-photos/${photo.id}` : undefined);
              const minimum = rows.length
                ? rows.reduce(
                    (lowest, row) => Math.min(lowest, row.price_satang),
                    Infinity,
                  )
                : profile?.base_price_satang;
              return (
                <article
                  key={href}
                  className="grid overflow-hidden rounded-2xl border border-navy/10 bg-white sm:grid-cols-[180px_1fr_auto] sm:items-center md:grid-cols-[220px_1fr_auto]"
                >
                  <div className="relative flex h-24 items-center justify-center bg-[#eee8dc] text-[#916c3c] sm:h-full sm:min-h-36">
                    {image ? (
                      <Image
                        src={image}
                        unoptimized
                        alt={name}
                        fill
                        sizes="220px"
                        className="object-cover"
                      />
                    ) : (
                      <Ship size={45} strokeWidth={1.1} aria-hidden="true" />
                    )}
                  </div>
                  <div className="px-5 pt-4 sm:py-5">
                    <h3 className="font-serif text-2xl font-semibold">
                      {name}
                    </h3>
                    {profile?.description && (
                      <p className="mt-2 line-clamp-2 break-words text-sm">
                        {profile.description}
                      </p>
                    )}
                    <p className="mt-2 text-sm text-muted-foreground">
                      {rows.length
                        ? [...new Set(rows.map((r) => r.pier))].join(" · ")
                        : l(
                            "No departures on sale yet",
                            "ยังไม่มีรอบเปิดจอง",
                            "暂无可订班次",
                          )}
                    </p>
                  </div>
                  <div className="grid gap-2 px-5 py-4 sm:border-l sm:border-navy/10">
                    {minimum != null && (
                      <p className="text-sm">
                        {rows.length
                          ? l("From", "เริ่มต้น", "起价")
                          : l("Standard fare", "ราคาปกติ", "标准票价")}{" "}
                        <strong className="text-lg">
                          {new Intl.NumberFormat(locale, {
                            style: "currency",
                            currency: "THB",
                          }).format(minimum / 100)}
                        </strong>
                      </p>
                    )}
                    <Link
                      href={href}
                      aria-label={
                        l("View departures", "ดูรอบเรือ", "查看班次") +
                        " · " +
                        name
                      }
                      className="flex w-fit items-center gap-3 rounded-lg bg-navy px-4 py-2.5 font-semibold text-white"
                    >
                      {l("View departures", "ดูรอบเรือ", "查看班次")}
                      <ArrowRight size={16} />
                    </Link>
                  </div>
                </article>
              );
            })}
          </>
        ) : (
          <>
            {currentProfile &&
              query.step !== "review" &&
              (currentProfile.description ||
                currentProfile.base_price_satang !== null) && (
                <section className="space-y-2">
                  {currentProfile.description && (
                    <p className="whitespace-pre-line break-words">
                      {currentProfile.description}
                    </p>
                  )}
                  {currentProfile.base_price_satang !== null && (
                    <p className="font-semibold">
                      {l(
                        "Standard adult fare",
                        "ราคาปกติผู้ใหญ่",
                        "成人标准票价",
                      )}{" "}
                      ·{" "}
                      {new Intl.NumberFormat(locale, {
                        style: "currency",
                        currency: "THB",
                      }).format(currentProfile.base_price_satang / 100)}
                    </p>
                  )}
                </section>
              )}
            <div>
              <h2 className="font-serif text-3xl">
                {query.step === "review"
                  ? l("Review your booking", "ตรวจสอบการจอง", "核对预订")
                  : l(
                      "Dates and tickets",
                      "เลือกรอบและจำนวนตั๋ว",
                      "选择班次和船票",
                    )}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {l(
                  "Times are shown in Bangkok time (GMT+7).",
                  "เวลาเดินเรือตามเวลาประเทศไทย (GMT+7)",
                  "班次均为曼谷时间（GMT+7）。",
                )}
              </p>
            </div>
            <RiverSelection
              key={[
                selectedCruise?.id,
                query.step,
                query.departure,
                query.day,
                query.qty,
                query.children,
              ].join("|")}
              review={query.step === "review"}
              cruiseId={selectedCruise?.id}
              locale={locale}
              dayLabels={Object.fromEntries(
                days.map((day) => [
                  day,
                  dateLabel.format(new Date(day + "T12:00:00Z")),
                ]),
              )}
              options={visible}
              contact={account?.email ?? account?.display_name}
              signedIn={!!account}
              reference={reviewRef ?? randomUUID()}
              initialDay={query.day}
              initialId={query.departure}
              initialChildren={Number(query.children)}
              initialQty={Number(query.qty)}
            />
          </>
        )}
      </section>
    </main>
  );
}
