"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { services } from "@/lib/service-menu";
import { Photo } from "@/components/rbc/common";
import { useRBC } from "@/components/rbc/provider";
import Link from "next/link";
import Image from "next/image";
import type { HomePackage, TravelOffer } from "@/lib/travel";
import styles from "./travel.module.css";

type Service = (typeof services)[number]["id"];
const privateTrips = [
  {
    id: "car",
    image: "car",
    en: "Car rental",
    th: "รถเช่า",
    detail: "Choose your car and pickup point.",
    thai: "เลือกรุ่นรถและจุดรับรถสำหรับทริปของคุณ",
  },
  {
    id: "boat",
    image: "yacht",
    en: "Private yacht charter",
    th: "เรือยอชต์เหมาลำ",
    detail: "Charter the whole boat for an island escape or a private party.",
    thai: "เหมาลำเที่ยวเกาะหรือจัดปาร์ตี้ส่วนตัวกลางทะเล",
  },
  {
    id: "jet",
    image: "jet",
    en: "Private jet charter",
    th: "เครื่องบินส่วนตัว",
    detail: "Set your route and request a tailored charter quote.",
    thai: "กำหนดเส้นทางและขอราคาเหมาลำเฉพาะเที่ยวบิน",
  },
] as const;

export default function TravelHome({
  initialService,
  initialTrip,
  offers,
  packages,
}: {
  initialService?: string;
  initialTrip: {
    from?: string;
    to?: string;
    start?: string;
    end?: string;
    guests?: string;
  };
  offers: TravelOffer[];
  packages: HomePackage[];
}) {
  const { locale, href, go, setState, amount } = useRBC();
  const l = (en: string, th: string) => (locale === "th" ? th : en);
  const [service, select] = useState<Service>(
    services.find((s) => s.id === initialService)?.id ?? "bundle",
  );
  const [trip, setTrip] = useState({
    from: String(initialTrip.from ?? ""),
    to: String(initialTrip.to ?? ""),
    start: String(initialTrip.start ?? ""),
    end: String(initialTrip.end ?? ""),
    guests: Math.min(99, Math.max(1, Number(initialTrip.guests) || 2)),
    time: "09:00",
    returnTime: "17:00",
    dropoff: "",
  });
  const bundle = service === "bundle",
    air = bundle || service === "flight",
    stay = bundle || service === "hotel",
    jet = service === "jet";
  const rental = service === "car" || service === "boat";
  const field = (key: keyof typeof trip, value: string | number) =>
    setTrip((old) => ({ ...old, [key]: value }));
  function choose(id: Service) {
    select(id);
  }
  function search(event: FormEvent) {
    event.preventDefault();
    if (rental) {
      const category = service === "car" ? "cars" : "boats";
      setState((s) => ({
        ...s,
        search: {
          ...s.search,
          category,
          location: trip.to.trim(),
          time: trip.time,
          returnTime: trip.returnTime,
          destination: trip.dropoff.trim() || trip.to.trim(),

          date: trip.start,
          returnDate: trip.end,
          guests: trip.guests,
        },
      }));
      go("search/" + category);
    } else {
      const query = new URLSearchParams({
        service,
        from: trip.from.trim(),
        to: trip.to.trim(),
        start: trip.start,
        end: stay ? trip.end : "",
        guests: String(trip.guests),
      });
      go("travel?" + query.toString());
    }
  }
  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <Image
          src="/images/coastal-resort.webp"
          alt=""
          fill
          sizes="100vw"
          loading="eager"
          fetchPriority="high"
          className={styles.resortImage}
        />
        <div className={styles.heroText}>
          <h1>
            {locale === "th"
              ? "ที่พักหรูและทริปส่วนตัวในไทย"
              : locale === "zh"
                ? "泰国奢华住宿与私人旅行"
                : "Luxury stays & private journeys in Thailand"}
          </h1>
        </div>
      </section>
      <div className={styles.wrap}>
        <section
          id="travel-booking"
          className={styles.panel}
          aria-label={l("Plan your trip", "วางแผนการเดินทาง")}
        >
          <div className={styles.tabs}>
            {services.map(({ id, icon: Icon, en, th, zh }) => (
              <button
                key={id}
                aria-pressed={id === service}
                onClick={() => choose(id)}
              >
                <Icon size={21} />
                {locale === "zh" ? zh : l(en, th)}
              </button>
            ))}
          </div>

          {service === "activities" ? (
            <section className={styles.activityFeature} aria-labelledby="featured-activity">
              <Image src="/images/chao-phraya-dusk.webp" alt="" width={320} height={180} sizes="(max-width: 600px) 100vw, 200px" className={styles.activityPhoto} />
              <div>
                <h2 id="featured-activity" className={styles.activityHeading}>
                  {locale === "th" ? "กิจกรรมแนะนำ" : locale === "zh" ? "精选活动" : "Featured activity"}
                </h2>
                <p className={styles.activityName}>
                  {locale === "th" ? "ตั๋วเรือแม่น้ำเจ้าพระยา" : locale === "zh" ? "湄南河船票" : "Chao Phraya river boat tickets"}
                </p>
              </div>
              <Link className={styles.cta} href={href("activities")}>
                {locale === "th" ? "ดูกิจกรรมทั้งหมด" : locale === "zh" ? "查看全部活动" : "View all activities"}
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </section>
          ) : (
            <form key={service} onSubmit={search} className={styles.form}>
              {(air || jet) && (
                <label>
                  {l("Flying from", "บินจาก")}
                  <input
                    required
                    maxLength={80}
                    list="travel-origins"
                    value={trip.from}
                    onChange={(e) => field("from", e.target.value)}
                    placeholder={l("Origin airport", "สนามบินต้นทาง")}
                  />
                </label>
              )}
              <label>
                {service === "boat"
                  ? l("Departure marina", "ท่าเรือต้นทาง")
                  : service === "car"
                    ? l("Pickup location", "จุดรับรถ")
                    : l("Destination", "จุดหมายปลายทาง")}
                <input
                  required
                  maxLength={80}
                  list="travel-destinations"
                  value={trip.to}
                  onChange={(e) => field("to", e.target.value)}
                  placeholder={l("City or location", "เมืองหรือสถานที่")}
                />
              </label>
              <label>
                {service === "hotel"
                  ? l("Check-in", "เช็กอิน")
                  : l("Start date", "วันเดินทาง")}
                <input
                  required
                  type="date"
                  min={new Intl.DateTimeFormat("sv-SE", {
                    timeZone: "Asia/Bangkok",
                  }).format(new Date())}
                  value={trip.start}
                  onChange={(e) => field("start", e.target.value)}
                />
              </label>
              {(stay || service === "car") && (
                <label>
                  {stay
                    ? l("Check-out", "เช็กเอาต์")
                    : l("Return date", "วันคืนรถ")}
                  <input
                    required
                    type="date"
                    min={
                      stay && trip.start
                        ? new Date(Date.parse(trip.start) + 86400000)
                            .toISOString()
                            .slice(0, 10)
                        : trip.start
                    }
                    value={trip.end}
                    onChange={(e) => field("end", e.target.value)}
                  />
                </label>
              )}
              <label>
                {l("Guests", "ผู้เดินทาง")}
                <input
                  required
                  type="number"
                  min="1"
                  max="99"
                  value={trip.guests || ""}
                  onChange={(e) => field("guests", Number(e.target.value))}
                />
              </label>
              {rental && (
                <label>
                  {l("Pickup time", "เวลาเริ่มบริการ")}
                  <input
                    type="time"
                    required
                    value={trip.time}
                    onChange={(e) => field("time", e.target.value)}
                  />
                </label>
              )}
              {service === "car" && (
                <>
                  <label>
                    {l("Return time", "เวลาคืนรถ")}
                    <input
                      type="time"
                      required
                      min={trip.start === trip.end ? trip.time : undefined}
                      value={trip.returnTime}
                      onChange={(e) => field("returnTime", e.target.value)}
                    />
                  </label>
                  <label>
                    {l("Drop-off location", "จุดคืนรถ")}
                    <input
                      value={trip.dropoff}
                      onChange={(e) => field("dropoff", e.target.value)}
                      placeholder={
                        trip.to || l("Same as pickup", "จุดเดียวกับที่รับรถ")
                      }
                    />
                  </label>
                </>
              )}
              <button className={styles.cta}>
                {jet
                  ? l("Request a quote", "ขอใบเสนอราคา")
                  : bundle
                    ? l("Search packages", "ค้นหาแพ็กเกจ")
                    : l("Search", "ค้นหา")}
                <ArrowRight size={16} />
              </button>
            </form>
          )}
        </section>
        <datalist id="travel-origins">
          {[...new Set(offers.map((o) => o.origin).filter(Boolean))].map(
            (v) => (
              <option key={v} value={v} />
            ),
          )}
        </datalist>
        <datalist id="travel-destinations">
          {[...new Set(offers.map((o) => o.destination))].map((v) => (
            <option key={v} value={v} />
          ))}
        </datalist>
        <section className={styles.charters}>
          <h2>{l("Your private journey", "เลือกการเดินทางส่วนตัว")}</h2>
          <div>
            {privateTrips.map((p) => (
              <a key={p.id} href="#travel-booking" onClick={() => choose(p.id)}>
                <Photo name={p.image} alt="" className={styles.photo} />
                <div className={styles.charterCopy}>
                  <h3>
                    {l(p.en, p.th)} <ArrowRight size={19} />
                  </h3>
                  <p>{l(p.detail, p.thai)}</p>
                  <b className={styles.tripAction}>
                    {p.id === "jet"
                      ? l("Request a quote", "ขอใบเสนอราคา")
                      : p.id === "boat"
                        ? l("Find a yacht", "ค้นหาเรือยอชต์")
                        : l("Find a car", "ค้นหารถ")}
                  </b>
                </div>
              </a>
            ))}
          </div>
        </section>
        <section className={styles.packages}>
          <h2>{l("Flight + stay packages", "แพ็กเกจเที่ยวบิน + ที่พัก")}</h2>
          {packages.length ? (
            <div className={styles.packageGrid}>
              {packages.map((p) => (
                <Link
                  key={p.flight_id + p.hotel_id}
                  className={styles.packageCard}
                  href={href(
                    "travel?" +
                      new URLSearchParams({
                        service: "bundle",
                        from: p.origin,
                        to: p.destination,
                        start: p.start,
                        end: p.end,
                        guests: "1",
                        flightId: p.flight_id,
                        hotelId: p.hotel_id,
                      }),
                  )}
                >
                  <small>EZY Airline · {p.flight}</small>
                  <h3>
                    {p.origin} → {p.destination}
                  </h3>
                  <p>{p.hotel}</p>
                  <p>
                    {p.start} — {p.end} · {p.nights} {l("nights", "คืน")}
                  </p>
                  <span>
                    {l("Booked separately", "ราคาจองแยก")}{" "}
                    <s>{amount(Number(p.separate) / 100)}</s>
                  </span>
                  <strong>
                    {amount(Number(p.total) / 100)}{" "}
                    <small>/ {l("1 guest", "1 คน")}</small>
                  </strong>
                  <b>
                    {l("Save", "ประหยัด")}{" "}
                    {amount((Number(p.separate) - Number(p.total)) / 100)}
                  </b>
                </Link>
              ))}
            </div>
          ) : (
            <div className={styles.packageIntro}>
              <div>
                <h3>
                  {l("Where would you like to stay?", "อยากบินไปพักที่ไหน?")}
                </h3>
                <p>
                  {l(
                    "Choose a city, then enter your dates to check EZY Airline flights and accommodation availability.",
                    "เลือกเมือง แล้วระบุวันเดินทางเพื่อค้นหาเที่ยวบิน EZY Airline พร้อมที่พัก",
                  )}
                </p>
                <div className={styles.cityLinks}>
                  {[
                    ["Phuket", "ภูเก็ต"],
                    ["Chiang Mai", "เชียงใหม่"],
                    ["Bangkok", "กรุงเทพฯ"],
                  ].map(([city, thai]) => (
                    <a
                      href="#travel-booking"
                      key={city}
                      onClick={() => {
                        choose("bundle");
                        field("to", city);
                      }}
                    >
                      {l(city, thai)} <ArrowRight size={14} />
                    </a>
                  ))}
                </div>
              </div>
              <Photo name="samui" alt="" className={styles.packagePhoto} />
            </div>
          )}
        </section>
        <section className={styles.destinations}>
          <h2>
            {l("Find your place in Thailand", "เลือกบรรยากาศที่อยากไปพัก")}
          </h2>
          <div>
            {[
              ["Phuket", "ภูเก็ต", "sea", "Andaman coast", "ชายฝั่งอันดามัน"],
              [
                "Bangkok",
                "กรุงเทพฯ",
                "bangkok",
                "Riverside city stays",
                "พักริมน้ำใจกลางเมือง",
              ],
              [
                "Koh Samui",
                "เกาะสมุย",
                "samui",
                "Island retreats",
                "พักผ่อนบนเกาะ",
              ],
              [
                "Chiang Mai",
                "เชียงใหม่",
                "chiangmai",
                "Northern highlands",
                "ขุนเขาทางเหนือ",
              ],
            ].map(([city, thai, img, mood, thaiMood]) => (
              <a
                href="#travel-booking"
                key={city}
                onClick={() => {
                  choose("hotel");
                  field("to", city);
                }}
              >
                <Photo name={img} className="absolute inset-0" alt="" />
                <span>
                  {l(city, thai)}
                  <small className={styles.destinationMood}>
                    {l(mood, thaiMood)}
                  </small>
                </span>
              </a>
            ))}
          </div>
        </section>

        {offers.length > 0 && (
          <section className={styles.private}>
            <h2>
              {l("Available flights and stays", "เที่ยวบินและที่พักที่เปิดจอง")}
            </h2>
            <div>
              {offers.slice(0, 6).map((o) => (
                <Link
                  className="rounded-xl border bg-white p-4"
                  key={o.id}
                  href={href(
                    "travel?" +
                      new URLSearchParams({
                        service: o.kind,
                        from: o.origin,
                        to: o.destination,
                        start: o.starts_on,
                        end: o.kind === "hotel" ? o.ends_on : "",
                        guests: "1",
                      }),
                  )}
                >
                  <small>
                    {o.kind === "flight" ? "EZY Airline" : l("Stay", "ที่พัก")}{" "}
                    · {o.destination}
                  </small>
                  <h3>
                    {o.title}
                    <ArrowRight size={16} />
                  </h3>
                  <p>
                    {o.starts_on}
                    {o.kind === "hotel" && " — " + o.ends_on}
                  </p>
                  <strong>{amount(Number(o.price_satang) / 100)}</strong> /{" "}
                  {o.kind === "flight"
                    ? l("seat", "ที่นั่ง")
                    : l("room, entire stay", "ห้อง ตลอดการเข้าพัก")}
                </Link>
              ))}
            </div>
          </section>
        )}
        <a className={styles.back} href={href("search/motorcycles")}>
          {l("Explore motorcycle rentals", "ดูบริการเช่ามอเตอร์ไซค์")}
        </a>
      </div>
    </div>
  );
}
