"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { MapPin, Clock, Minus, Plus, Ship } from "lucide-react";
import Link from "next/link";
import type { RiverDeparture } from "@/lib/server/river-tickets";
import { bookRiver } from "./actions";

export function RiverSelection({
  locale,
  cruiseId,
  options,
  dayLabels,
  signedIn,
  review,
  contact,
  reference,
  initialDay,
  initialId,
  initialQty,
  initialChildren,
}: {
  locale: string;
  cruiseId?: string;
  options: RiverDeparture[];
  dayLabels: Record<string, string>;
  signedIn: boolean;
  review: boolean;
  contact?: string;
  reference: string;
  initialDay?: string;
  initialId?: string;
  initialQty: number;
  initialChildren: number;
}) {
  const router = useRouter();
  const l = (en: string, th: string, zh: string) =>
    locale === "th" ? th : locale === "zh" ? zh : en;
  const days = [...new Set(options.map((o) => o.departure.slice(0, 10)))];
  const [day, setDay] = useState(
    initialDay && days.includes(initialDay) ? initialDay : days[0],
  );
  const [id, setId] = useState(initialId ?? "");
  const [quantity, setQuantity] = useState(
    Number.isInteger(initialQty) && initialQty >= 1 && initialQty <= 99
      ? initialQty
      : 1,
  );
  const [childCount, setChildCount] = useState(
    Number.isInteger(initialChildren) &&
      initialChildren >= 0 &&
      initialChildren < 99
      ? initialChildren
      : 0,
  );
  const [failed, setFailed] = useState(false),
    [pending, start] = useTransition();
  const shown = options.filter((o) => o.departure.startsWith(day));
  const selected = shown.find((o) => o.id === id) ?? shown[0];
  const money = (satang: number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "THB",
      currencyDisplay: "code",
    }).format(satang / 100);
  const detailUrl = `/${locale}/activities?${cruiseId ? "cruise=" + cruiseId : "other=1"}`;
  if (
    review &&
    (!selected ||
      selected.id !== initialId ||
      selected.departure.slice(0, 10) !== initialDay ||
      quantity !== initialQty ||
      childCount !== initialChildren ||
      (childCount > 0 && selected.child_price_satang === null) ||
      quantity + childCount > Math.min(99, selected.available))
  ) {
    return (
      <section
        role="status"
        className="space-y-4 rounded-xl border bg-white p-6"
      >
        <p>
          {l(
            "This selection is no longer available.",
            "รอบเรือหรือจำนวนตั๋วที่เลือกไม่พร้อมให้จองแล้ว",
            "所选班次或票数已不可用。",
          )}
        </p>
        <Link className="underline" href={detailUrl}>
          {l("Choose tickets again", "เลือกรอบและตั๋วใหม่", "重新选择船票")}
        </Link>
      </section>
    );
  }
  if (!selected)
    return (
      <div className="rounded-2xl border bg-secondary/40 p-6">
        <h3 className="font-semibold">
          {l(
            "No departures on sale yet",
            "ยังไม่มีรอบเรือเปิดจอง",
            "暂无可订班次",
          )}
        </h3>
        <p className="mt-2 text-sm">
          {l(
            "Boarding piers, prices and departure times will appear here when RBC GO opens reservations.",
            "เมื่อ RBC GO เปิดจอง คุณจะเห็นท่าเรือ ราคา และเวลาออกเรือที่นี่",
            "RBC GO 开放预订后，此处将显示码头、票价和出发时间。",
          )}
        </p>
      </div>
    );
  const children = selected.child_price_satang === null ? 0 : childCount;
  const totalTickets = quantity + children;
  const valid =
    Number.isInteger(quantity) &&
    quantity >= 1 &&
    totalTickets <= Math.min(99, selected.available);
  const next =
    `/${locale}/activities?` +
    new URLSearchParams({
      day,
      departure: selected.id,
      ...(cruiseId ? { cruise: cruiseId } : { other: "1" }),
      qty: String(quantity),
      children: String(children),
    });
  const reviewUrl = next + "&step=review&ref=" + reference;
  if (review)
    return (
      <section className="mx-auto grid w-full max-w-2xl gap-5 rounded-2xl border border-navy/10 bg-white p-5 md:p-8">
        <h3 className="flex items-center gap-3 font-serif text-2xl">
          <Ship size={24} />
          {selected.title}
        </h3>
        <dl className="grid grid-cols-[minmax(6.5rem,auto)_minmax(0,1fr)] gap-x-5 gap-y-3 border-y py-4">
          <dt>{l("Departure", "วันและเวลาออกเรือ", "出发时间")}</dt>
          <dd className="text-right font-semibold">{selected.departure}</dd>
          <dt>{l("Boarding pier", "ท่าขึ้นเรือ", "登船码头")}</dt>
          <dd className="text-right">{selected.pier}</dd>
          {contact && (
            <>
              <dt>{l("Booked by", "ผู้จอง", "预订人")}</dt>
              <dd className="break-words text-right">{contact}</dd>
            </>
          )}
          <dt>
            {selected.child_price_satang === null
              ? l("Tickets", "ตั๋ว", "船票")
              : l("Adults", "ผู้ใหญ่", "成人")}{" "}
            × {quantity}
          </dt>
          <dd className="text-right">
            {money(quantity * selected.price_satang)}
          </dd>
          {children > 0 && (
            <>
              <dt>
                {l("Children", "เด็ก", "儿童")} × {children}
              </dt>
              <dd className="text-right">
                {money(children * (selected.child_price_satang ?? 0))}
              </dd>
            </>
          )}
        </dl>
        <div className="flex justify-between gap-4 rounded-lg bg-[#f4eddf] p-4 font-semibold">
          <span>{l("Pay at the pier", "ยอดชำระที่ท่าเรือ", "码头付款")}</span>
          <span>
            {money(
              quantity * selected.price_satang +
                children * (selected.child_price_satang ?? 0),
            )}
          </span>
        </div>
        {selected.cancellation && (
          <div>
            <h4 className="font-semibold">
              {l("Cancellation terms", "เงื่อนไขการยกเลิก", "取消条款")}
            </h4>
            <p>{selected.cancellation}</p>
          </div>
        )}
        {selected.instructions && (
          <div>
            <h4 className="font-semibold">
              {l("Boarding instructions", "คำแนะนำการขึ้นเรือ", "登船说明")}
            </h4>
            <p>{selected.instructions}</p>
          </div>
        )}
        {failed && (
          <p role="alert">
            {l(
              "Unable to confirm. Check My bookings or choose tickets again.",
              "ยังยืนยันไม่ได้ โปรดตรวจการจองของฉันหรือเลือกรอบใหม่",
              "未能确认，请查看我的预订或重新选择。",
            )}{" "}
            <Link className="underline" href={`/${locale}/account/bookings`}>
              {l("My bookings", "การจองของฉัน", "我的预订")}
            </Link>
          </p>
        )}
        {signedIn ? (
          <button
            disabled={pending || !valid}
            className="rounded-lg bg-navy p-3 font-semibold text-white disabled:opacity-50"
            onClick={() => {
              if (!signedIn || !valid || pending) return;
              setFailed(false);
              start(async () => {
                try {
                  const ok = await bookRiver(
                    reference,
                    selected.id,
                    totalTickets,
                    selected.price_satang,
                    children,
                    selected.child_price_satang ?? 0,
                  );
                  if (ok)
                    router.replace(`/${locale}/activities?ticket=${reference}`);
                  else setFailed(true);
                } catch {
                  setFailed(true);
                }
              });
            }}
          >
            {pending
              ? l("Confirming…", "กำลังยืนยัน…", "正在确认…")
              : l("Confirm reservation", "ยืนยันการจองตั๋ว", "确认预订")}
          </button>
        ) : (
          <Link
            className="rounded-lg bg-navy p-3 text-center font-semibold text-white"
            href={`/${locale}/email?next=${encodeURIComponent(reviewUrl)}`}
          >
            {l(
              "Sign in to confirm",
              "เข้าสู่ระบบเพื่อยืนยันการจอง",
              "登录以确认预订",
            )}
          </Link>
        )}
        <Link className="text-center underline" href={next}>
          {l("Edit tickets", "แก้ไขรอบและจำนวนตั๋ว", "修改船票")}
        </Link>
      </section>
    );
  return (
    <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(280px,1fr)]">
      <fieldset disabled={pending} className="min-w-0 space-y-5">
        <legend className="mb-3 font-semibold">
          {l("Travel date", "วันเดินทาง", "出行日期")}
        </legend>
        <div className="flex gap-2 overflow-x-auto pb-2">
          {days.map((d) => (
            <button
              type="button"
              key={d}
              aria-pressed={d === day}
              onClick={() => {
                setDay(d);
                setId("");
                setChildCount(0);
                setQuantity(1);
                setFailed(false);
              }}
              className="shrink-0 rounded-lg border border-navy/15 px-4 py-3 aria-pressed:bg-navy aria-pressed:text-white motion-safe:transition-colors"
            >
              {dayLabels[d]}
            </button>
          ))}
        </div>
        <fieldset className="grid gap-3">
          <legend className="mb-3 font-semibold">
            {l(
              "Departure & boarding pier",
              "รอบเรือและท่าขึ้นเรือ",
              "班次及登船码头",
            )}
          </legend>
          {shown.map((o) => (
            <label
              key={o.id}
              className="grid cursor-pointer gap-3 rounded-xl border border-navy/15 bg-white p-4 has-checked:border-[#96734f] has-checked:shadow-sm motion-safe:transition-colors"
            >
              <span className="flex flex-wrap items-center gap-4">
                {o.has_photo && (
                  <Image
                    unoptimized
                    src={`/api/river-photos/${o.id}`}
                    alt={o.title}
                    width={160}
                    height={108}
                    className="h-24 w-36 rounded-lg object-cover"
                  />
                )}
                <span className="min-w-0 flex-1">
                  <strong className="font-serif text-xl">{o.title}</strong>
                  <span className="mt-2 flex items-center gap-2">
                    <MapPin size={16} />
                    {o.pier}
                  </span>
                  <span className="flex items-center gap-2">
                    <Clock size={16} />
                    {o.departure.slice(11)}
                    {o.finish &&
                      " – " +
                        (o.finish.slice(0, 10) === day
                          ? o.finish.slice(11)
                          : o.finish)}
                  </span>
                </span>
                <span className="font-semibold">{money(o.price_satang)}</span>
                <input
                  type="radio"
                  name="departure"
                  checked={selected.id === o.id}
                  onChange={() => {
                    setId(o.id);
                    setQuantity(1);
                    setChildCount(0);
                    setFailed(false);
                  }}
                />
              </span>
              {o.cancellation && (
                <span className="border-t pt-2 text-sm text-muted-foreground">
                  {o.cancellation}
                </span>
              )}
            </label>
          ))}
        </fieldset>
      </fieldset>
      <aside className="grid gap-4 rounded-xl bg-navy p-6 text-white shadow-lg lg:sticky lg:top-32">
        <h3 className="font-serif text-2xl">
          {l("Your reservation", "สรุปการจอง", "预订详情")}
        </h3>
        <div className="border-y border-white/25 py-4">
          <strong className="flex items-center gap-2">
            <Ship size={18} />
            {selected.title}
          </strong>
          <p>
            {selected.departure} · {selected.pier}
          </p>
          {selected.instructions && (
            <p className="mt-2 text-sm">{selected.instructions}</p>
          )}
        </div>
        {[
          {
            label:
              selected.child_price_satang === null
                ? l("Tickets", "จำนวนตั๋ว", "船票")
                : l("Adults", "ผู้ใหญ่", "成人"),
            value: quantity,
            set: setQuantity,
            min: 1,
            price: selected.price_satang,
          },
          ...(selected.child_price_satang === null
            ? []
            : [
                {
                  label:
                    l("Children", "เด็ก", "儿童") + " · " + selected.child_ages,
                  value: children,
                  set: setChildCount,
                  min: 0,
                  price: selected.child_price_satang,
                },
              ]),
        ].map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between gap-2"
          >
            <span>
              {row.label}
              <small className="block text-white/75">{money(row.price)}</small>
            </span>
            <div className="flex items-center rounded-md border border-white/40">
              <button
                aria-label={"− " + row.label}
                disabled={pending || row.value <= row.min}
                type="button"
                onClick={() => row.set(row.value - 1)}
                className="p-3 disabled:opacity-30"
              >
                <Minus size={14} />
              </button>
              <output className="min-w-5 text-center">{row.value}</output>
              <button
                aria-label={"+ " + row.label}
                type="button"
                disabled={
                  pending || totalTickets >= Math.min(99, selected.available)
                }
                onClick={() => row.set(row.value + 1)}
                className="p-3 disabled:opacity-30"
              >
                <Plus size={14} />
              </button>
            </div>
          </div>
        ))}
        <div
          aria-live="polite"
          className="flex flex-wrap items-baseline justify-between gap-2 border-t border-white/25 pt-4"
        >
          <span>{l("Pay at the pier", "ยอดชำระที่ท่าเรือ", "码头付款")}</span>
          <strong className="font-serif text-2xl">
            {money(
              selected.price_satang * quantity +
                (selected.child_price_satang ?? 0) * children,
            )}
          </strong>
        </div>
        {valid ? (
          <Link
            href={reviewUrl}
            className="rounded-lg bg-[#ebd4af] p-3 text-center font-semibold text-navy"
          >
            {l("Review booking", "ตรวจสอบการจอง", "核对预订")}
          </Link>
        ) : (
          <p role="status">
            {l(
              "Reduce the ticket quantity to continue.",
              "กรุณาลดจำนวนตั๋วให้ตรงกับที่นั่งว่าง",
              "请减少票数。",
            )}
          </p>
        )}
      </aside>
    </div>
  );
}
