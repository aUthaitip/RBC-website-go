import Image from "next/image";
import { MapPin } from "lucide-react";
import { randomUUID } from "node:crypto";
import { currentAccount } from "@/lib/server/auth";
import { riverDepartures } from "@/lib/server/river-tickets";
import { RiverSelection } from "./selection";

export const dynamic = "force-dynamic";
export default async function Activities({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    day?: string;
    departure?: string;
    qty?: string;
    children?: string;
  }>;
}) {
  const [{ locale }, query, departures, account] = await Promise.all([
    params,
    searchParams,
    riverDepartures(),
    process.env.DATABASE_URL ? currentAccount() : null,
  ]);
  const l = (en: string, th: string, zh: string) =>
    locale === "th" ? th : locale === "zh" ? zh : en;
  return (
    <main className="bg-[#faf8f4] pb-16 text-navy">
      <header className="relative isolate flex min-h-72 flex-col justify-end overflow-hidden bg-navy px-[max(6vw,24px)] pb-10 text-white md:min-h-[390px] md:pb-14">
        <Image
          src="/images/chao-phraya-dusk.webp"
          alt=""
          fill
          sizes="100vw"
          priority
          className="-z-20 object-cover object-center"
        />
        <div className="absolute inset-0 -z-10 bg-linear-to-r from-slate-950/65 via-slate-950/15 to-transparent" />
        <p className="mb-3 flex items-center gap-2 text-sm font-semibold">
          <MapPin size={16} />
          {l("Bangkok, Thailand", "กรุงเทพมหานคร ประเทศไทย", "泰国曼谷")}
        </p>
        <h1 className="max-w-xl font-serif text-4xl leading-tight md:text-6xl">
          {l(
            "Chao Phraya river boat tickets",
            "ตั๋วเรือแม่น้ำเจ้าพระยา",
            "湄南河船票",
          )}
        </h1>
      </header>
      <section className="mx-auto grid max-w-7xl gap-6 px-5 pt-8 md:px-10 md:pt-10">
        <div>
          <h2 className="font-serif text-3xl">
            {l("Choose your departure", "เลือกรอบเดินเรือ", "选择班次")}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {l(
              "All departures are shown in Bangkok time (GMT+7).",
              "รอบเรือทั้งหมดแสดงตามเวลากรุงเทพฯ (GMT+7)",
              "所有班次均为曼谷时间（GMT+7）。",
            )}
          </p>
        </div>
        <RiverSelection
          locale={locale}
          options={departures}
          signedIn={!!account}
          reference={randomUUID()}
          initialDay={query.day}
          initialId={query.departure}
          initialChildren={Number(query.children)}
          initialQty={Number(query.qty)}
        />
      </section>
    </main>
  );
}
