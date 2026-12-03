import shared from "./translations/th/shared.json";
import home from "./translations/th/home.json";
import search from "./translations/th/search.json";
import vehicle from "./translations/th/vehicle.json";
import booking from "./translations/th/booking.json";
import account from "./translations/th/account.json";
import partner from "./translations/th/partner.json";
import operations from "./translations/th/operations.json";
import experiences from "./translations/th/experiences.json";
import guide from "./translations/th/guide.json";
import catalog from "./translations/th/catalog.json";
import legacy from "./translations/th/legacy.json";
import workspace from "./translations/th/workspace.json";
import zhWorkspace from "./translations/zh/workspace.json";
import zhShared from "./translations/zh/shared.json";
import zhHome from "./translations/zh/home.json";
import zhSearch from "./translations/zh/search.json";
import zhVehicle from "./translations/zh/vehicle.json";
import zhBooking from "./translations/zh/booking.json";
import zhAccount from "./translations/zh/account.json";
import zhExperiences from "./translations/zh/experiences.json";
import zhCatalog from "./translations/zh/catalog.json";
import type { Currency, Locale } from "./domain";

// Keep the public translate() API stable while editing copy in page-specific files.
const dictionary: Record<string, string> = {
  ...shared,
  ...home,
  ...search,
  ...vehicle,
  ...booking,
  ...account,
  ...partner,
  ...operations,
  ...experiences,
  ...guide,
  ...catalog,
  ...legacy,
  ...workspace,
};

const chineseDictionary: Record<string, string> = {
  ...zhShared,
  ...zhHome,
  ...zhSearch,
  ...zhVehicle,
  ...zhBooking,
  ...zhAccount,
  ...zhExperiences,
  ...zhCatalog,
  ...zhWorkspace,
};

export function createTranslator(locale: string) {
  const supported: Locale = locale === "en" || locale === "zh" ? locale : "th";
  return (text: string) => translate(supported, text);
}
export function bookingStatusLabel(locale: string, status: string) {
  const labels: Record<string, string> = {
    requested: "Awaiting a quote from RBC GO",
    held: "Awaiting payment",
    confirmed: "Booking confirmed",
    completed: "Completed",
    declined: "RBC GO could not confirm this request",
    cancelled: "Cancelled",
    expired: "Quote expired",
  };
  return createTranslator(locale)(labels[status] ?? status);
}

export function translate(locale: Locale, text: string): string {
  if (locale === "en") return text;
  const key = text.replace(/\s+/g, " ").trim();
  const translated = (locale === "zh" ? chineseDictionary : dictionary)[key];
  if (translated) return translated;
  const parts = key.split(" · ");
  if (parts.length > 1)
    return parts.map((p) => translate(locale, p)).join(" · ");
  const units: Record<string, string> =
    locale === "zh"
      ? {
          day: "天",
          days: "天",
          trip: "次行程",
          charter: "次包租",
          guests: "人",
          seats: "座",
          hour: "小时",
        }
      : {
          day: "วัน",
          days: "วัน",
          trip: "ทริป",
          charter: "เหมาลำ",
          guests: "คน",
          seats: "ที่นั่ง",
          hour: "ชั่วโมง",
        };
  const count = key.match(/^(\d+) (days?|trip|charter|guests|seats|hour)$/);
  if (count) return `${count[1]} ${units[count[2]]}`;
  return key;
}
export const formatDate = (locale: Locale, date: string) =>
  new Intl.DateTimeFormat(
    locale === "th" ? "th-TH" : locale === "zh" ? "zh-CN" : "en-GB",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
    },
  ).format(new Date(`${date}T12:00:00`));
// ECB reference rates per EUR, 2026-11-27. Bookings are settled in THB.
const perEuro = { THB: 37.177, USD: 1.0957, CNY: 7.2912 };
export const money = (
  baht: number,
  currency: Currency,
  locale: string = "en-US",
) =>
  new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    currencyDisplay: "code",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(
    currency === "THB" ? baht : (baht * perEuro[currency]) / perEuro.THB,
  );
