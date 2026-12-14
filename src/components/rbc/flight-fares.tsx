import { ArrowRight, ArrowUpRight, Plane } from "lucide-react";
import { ezyPublishedFares } from "@/lib/ezy-flights";
import styles from "./flights.module.css";

export function FlightFares({
  locale,
  onChoose,
}: {
  locale: string;
  onChoose: (from: string, to: string) => void;
}) {
  const lang = locale === "th" || locale === "zh" ? locale : "en";
  const t = (en: string, th: string, zh: string) => ({ en, th, zh })[lang];
  return (
    <section className={styles.fares}>
      <header>
        <h2>{t("Published fares", "ค่าโดยสารอ้างอิง", "参考票价")}</h2>
        <p>
          {t(
            "Published by EZY Airlines · November 2026",
            "ราคาที่สายการบินประกาศ · พฤศจิกายน 2569",
            "EZY Airlines 公布于 2026 年 11 月",
          )}
        </p>
      </header>
      <div className={styles.fareGrid}>
        {ezyPublishedFares.map(({ from, to, baht, source }) => (
          <article key={from.code} className={styles.fare}>
            <div className={styles.ticketTop}>
              <div className={styles.airport}>
                <strong>{from.code}</strong>
                <span>{from[lang]}</span>
              </div>
              <div className={styles.path} aria-hidden="true">
                <Plane size={17} />
              </div>
              <div className={styles.airport}>
                <strong>{to.code}</strong>
                <span>{to[lang]}</span>
              </div>
              <strong className={styles.price}>
                ฿{baht.toLocaleString("en-US")}
              </strong>
            </div>
            <footer>
              <a href={source}>
                {t("Airline announcement", "ประกาศสายการบิน", "航司公告")}{" "}
                <ArrowUpRight size={15} />
              </a>
              <button
                type="button"
                aria-label={
                  t("Select route", "เลือกเส้นทาง", "选择航线") +
                  " " +
                  from.code +
                  " → " +
                  to.code
                }
                onClick={() => onChoose(from.en, to.en)}
              >
                {t("Select route", "เลือกเส้นทาง", "选择航线")}{" "}
                <ArrowRight size={16} />
              </button>
            </footer>
          </article>
        ))}
      </div>
      <p>
        {t(
          "Search your travel date for available seats and booking prices.",
          "เลือกวันเดินทางเพื่อดูที่นั่งและราคาที่เปิดจองจริง",
          "请选择出行日期查看可订座位和票价。",
        )}
      </p>
    </section>
  );
}
