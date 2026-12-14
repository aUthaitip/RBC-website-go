import { staffLoginPath } from "@/lib/staff-navigation";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { homePackages, upcomingOffers } from "@/lib/server/travel-inventory";
import TravelHome from "@/components/rbc/travel-home";
import { ScreenRouter } from "@/components/rbc/screen-router";
import {
  validRoute,
  vehicleById,
  type Category,
  type Locale,
} from "@/lib/domain";
import { translate } from "@/lib/i18n";
import { currentStaff } from "@/lib/server/staff-auth";
import { listPublicListings } from "@/lib/server/public-listings";
type Props = {
  searchParams: Promise<{
    service?: string;
    from?: string;
    to?: string;
    start?: string;
    end?: string;
    guests?: string;
  }>;
  params: Promise<{ locale: string; slug?: string[] }>;
};
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug = [] } = await params;
  if (
    [
      "vehicle",
      "checkout",
      "confirmation",
      "experience",
      "experiences",
      "guide",
    ].includes(slug[0])
  )
    notFound();
  const titles: Record<string, string> = {
    search: "Search Vehicles",
    vehicle: vehicleById(slug[1])?.name || "Listing details",
    checkout: "Checkout",
    quote: "Quotation",
    request: "Request a Quote",
    confirmation: "Confirmation",
    account: "Customer account",
    partner: "Partner portal",
    operations: "Operations dashboard",
    apply: "Partner application",
    wizard: "Listing wizard",
    experiences: "Trips & Experiences",
    guide: "Design guide",
    help: "Help",
  };
  return {
    ...(!slug.length &&
      locale === "en" && {
        description:
          "Plan your trip to Thailand with EZY Airlines flights, stays, car rentals, yacht charters and private jet quotes from RBC GO.",
      }),
    title: translate(
      locale as Locale,
      titles[slug[0]] ||
        (locale === "th"
          ? "จองเที่ยวบิน ที่พัก และทริปส่วนตัว"
          : "Flights, stays & private trips in Thailand"),
    ),
  };
}
export default async function Page({ params, searchParams }: Props) {
  const { locale, slug = [] } = await params;
  if (
    [
      "vehicle",
      "checkout",
      "confirmation",
      "experience",
      "experiences",
      "guide",
      "request",
    ].includes(slug[0])
  )
    notFound();
  if (slug[0] === "request" && vehicleById(slug[1]))
    redirect(`/${locale}/checkout/${slug[1]}`);
  if (slug[0] === "quote" || (slug[0] === "account" && slug[1] === "requests"))
    redirect(`/${locale}/account/bookings`);
  if (!validRoute(slug)) notFound();
  if (["partner", "wizard", "apply"].includes(slug[0])) redirect(`/${locale}`);
  if (slug[0] === "operations") {
    if (!(await currentStaff())) redirect(staffLoginPath(locale));
    redirect(`/${locale}/operations/travel`);
  }
  if (!slug.length) {
    const [criteria, offers, packages] = await Promise.all([
      searchParams,
      upcomingOffers(),
      homePackages(),
    ]);
    return (
      <TravelHome
        key={JSON.stringify(criteria)}
        initialTrip={criteria}
        initialService={criteria.service}
        offers={offers}
        packages={packages}
      />
    );
  }
  const publicListings =
    process.env.DATABASE_URL && slug[0] === "search"
      ? await listPublicListings(slug[1] as Category)
      : [];
  return (
    <ScreenRouter
      key={slug.join("/")}
      parts={slug}
      publicListings={publicListings}
    />
  );
}
