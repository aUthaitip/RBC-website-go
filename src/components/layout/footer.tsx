"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@/components/layout/brand-logo";
import { categories } from "@/lib/domain";
import { useRBC } from "@/components/rbc/provider";

export function Footer() {
  const { t, href, locale } = useRBC();
  const pathname = usePathname();
  const workspace = pathname.split("/")[2];
  const internal = workspace === "partner" || workspace === "operations";
  return (
    <footer className="bg-navy pb-24 pt-8 text-white md:pb-8">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 md:px-5 md:grid-cols-[2fr_1fr_1fr]">
        <div>
          <Link
            href={href()}
            className="inline-flex rounded-md bg-white px-3 py-2"
          >
            <BrandLogo className="w-32" />
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-7 text-white/65">
            {locale === "th"
              ? "เที่ยวบิน EZY Airlines ที่พัก และทริปส่วนตัวทั่วไทย"
              : "EZY Airlines flights, stays and private travel in Thailand."}
          </p>
        </div>
        {[
          {
            title: "Explore",
            links: [
              [
                locale === "th" ? "เที่ยวบิน + ที่พัก" : "Flight + Stay",
                "?service=bundle#travel-booking",
              ],
              [
                locale === "th" ? "ที่พัก" : "Stays",
                "?service=hotel#travel-booking",
              ],
              [
                locale === "th" ? "เที่ยวบิน" : "Flights",
                "?service=flight#travel-booking",
              ],
              ...categories.map((c) => [
                c.name,
                c.id === "jets"
                  ? "?service=jet#travel-booking"
                  : `search/${c.id}`,
              ]),
            ],
          },
          {
            title: "Support",
            links: [
              ["Help", "help"],
              ["My Bookings", "account/bookings"],
              ["Cancellation and refunds", "help#cancellations"],
              ["Data and privacy", "help#privacy"],
            ],
          },
        ].map((group) => (
          <div key={group.title}>
            <p className="mb-3 font-semibold">{t(group.title)}</p>
            <div className="flex flex-col gap-2.5 text-sm text-white/65">
              {group.links.map(([name, url]) => (
                <Link key={name} className="hover:text-white" href={href(url)}>
                  {t(name)}
                </Link>
              ))}
            </div>
          </div>
        ))}
        <div className="border-t border-white/15 pt-6 text-xs text-white/50 md:col-span-3">
          © 2026 RBC GO
          {internal && (
            <div className="mt-3 flex flex-wrap items-center gap-4">
              <span>{t("Staff tools")}</span>
              <Link className="underline" href={href("operations/overview")}>
                {t("Operations")}
              </Link>
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}
