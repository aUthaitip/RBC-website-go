import { createTranslator } from "@/lib/i18n";
import { StaffSubmit } from "@/components/operations/submit-button";
import { DisplayPrice } from "@/components/customer/display-price";
import { charterRequests } from "@/lib/server/charter-requests";
import { updateCharter } from "@/app/[locale]/travel/charter-actions";
export async function CharterRequests({
  customer,
  locale,
  service,
  items: provided,
}: {
  customer?: string;
  locale: string;
  service?: "boat" | "jet";
  items?: Array<Awaited<ReturnType<typeof charterRequests>>[number]>;
}) {
  const items = provided ?? (await charterRequests(customer, service)),
    t = createTranslator(locale),
    l = (en: string, th: string) => (locale === "th" ? th : t(en));
  if (!items.length)
    return (
      <p className="text-muted-foreground">
        {locale === "th"
          ? "ยังไม่มีคำขอ"
          : locale === "zh"
            ? "暂无请求"
            : "No requests yet"}
      </p>
    );
  return (
    <>
      {items.map((item) => (
        <article
          key={item.id}
          className="space-y-2 rounded-xl border bg-card p-5"
        >
          <h3 className="text-lg font-bold">
            {item.service === "boat"
              ? t("Boat charter")
              : l("Private jet", "เครื่องบินส่วนตัว")}{" "}
            · {item.origin} → {item.destination}
          </h3>
          <p>
            {item.departure} · {item.guests} {l("guests", "คน")} ·{" "}
            {item.contact}
          </p>
          <p>{item.details}</p>
          <strong>
            {item.status === "requested"
              ? l("Awaiting a quote", "รอใบเสนอราคา")
              : item.status === "offered"
                ? l("Quote ready", "ได้รับใบเสนอราคาแล้ว")
                : l("Booking confirmed", "ยืนยันการจองแล้ว")}
          </strong>
          {item.status !== "requested" && (
            <p>
              {item.offer} ·{" "}
              {customer ? (
                <DisplayPrice satang={item.price_satang} />
              ) : (
                new Intl.NumberFormat(locale, {
                  style: "currency",
                  currency: "THB",
                }).format(Number(item.price_satang) / 100)
              )}
            </p>
          )}
          {((!customer && item.status === "requested") ||
            (customer && item.status === "offered")) && (
            <form action={updateCharter} className="grid max-w-lg gap-3">
              <input type="hidden" name="id" value={item.id} />
              <input type="hidden" name="locale" value={locale} />
              <input type="hidden" name="revision" value={item.revision} />
              {customer ? (
                <>
                  <button
                    className="rounded bg-primary p-2 text-primary-foreground"
                    formNoValidate
                    name="operation"
                    value="accept"
                  >
                    {l("Accept quote and confirm", "ยอมรับราคาและยืนยันการจอง")}
                  </button>
                  <label>
                    {l("Requested changes", "รายละเอียดที่ต้องการปรับ")}
                    <textarea
                      className="block w-full rounded border p-2"
                      required
                      maxLength={1000}
                      name="details"
                    />
                  </label>
                  <button
                    className="rounded border p-2"
                    name="operation"
                    value="revise"
                  >
                    {l("Request revised quote", "ขอปรับใบเสนอราคา")}
                  </button>
                </>
              ) : (
                <>
                  <label>
                    {t(
                      item.service === "boat"
                        ? "Boat, itinerary and inclusions"
                        : "Aircraft, schedule and inclusions",
                    )}
                    <textarea
                      className="block w-full rounded border p-2"
                      required
                      name="offer"
                      maxLength={2000}
                    />
                  </label>
                  <label>
                    {t("Charter total (THB)")}
                    <input
                      className="block rounded border p-2"
                      type="number"
                      name="price"
                      min="0.01"
                      step=".01"
                      required
                    />
                  </label>
                  <StaffSubmit
                    className="rounded bg-primary p-2 text-primary-foreground"
                    name="operation"
                    value="offer"
                  >
                    {t("Send quote")}
                  </StaffSubmit>
                </>
              )}
            </form>
          )}
        </article>
      ))}
    </>
  );
}
