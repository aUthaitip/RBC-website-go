"use client";
import { BrandLogo } from "@/components/layout/brand-logo";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  Search,
  CalendarDays,
  Heart,
  UserRound,
  CircleHelp,
  LogOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetClose,
} from "@/components/ui/sheet";
import { useRBC } from "@/components/rbc/provider";
import { useCustomerAuth } from "@/components/customer/auth/provider";
import { LanguageSwitcher } from "./language-switcher";
import { AccountMenu } from "@/components/customer/account-menu";
import { accountPrimaryLinks } from "@/components/customer/account-navigation";
import { accountAreaForPath } from "@/lib/account-area";
import { cn } from "@/lib/utils";

export function Navbar() {
  const { locale, t, href } = useRBC(),
    { customer, openAuth, signOut } = useCustomerAuth();
  const services = [
    ["bundle", "Flight + Stay", "เที่ยวบิน + ที่พัก", "机票 + 住宿"],
    ["activities", "Activities", "กิจกรรม", "活动"],
    ["hotel", "Stays", "ที่พัก", "住宿"],
    ["flight", "Flights", "เที่ยวบิน", "机票"],
    ["car", "Car rental", "เช่ารถ", "租车"],
    ["boat", "Boat charter", "เหมาลำเรือ", "包船"],
    ["jet", "Private jet", "เครื่องบินส่วนตัว", "私人飞机"],
  ];
  return (
    <header className="sticky top-0 z-30 border-b bg-white text-navy">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-4 px-4 md:px-8">
        <Link
          href={href()}
          aria-label={`RBC GO · ${t("Home")}`}
          className="mr-auto inline-flex min-h-11 shrink-0 items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          <BrandLogo className="w-24 sm:w-28" />
        </Link>
        <LanguageSwitcher darkText />
        <Link
          className="hidden items-center gap-2 text-sm font-semibold md:flex"
          href={href("help")}
        >
          <CircleHelp size={17} />
          {t("Help")}
        </Link>
        <Link
          className="hidden items-center gap-2 text-sm font-semibold md:flex"
          href={href("account/bookings")}
        >
          <CalendarDays size={17} />
          {t("My Bookings")}
        </Link>
        {customer ? (
          <AccountMenu glass />
        ) : (
          <div className="hidden gap-2 md:flex">
            <Button variant="outline" onClick={() => openAuth("login")}>
              {t("Sign In")}
            </Button>
            <Button onClick={() => openAuth("register")}>
              {t("Create an account")}
            </Button>
          </div>
        )}
        <Sheet>
          <SheetTrigger asChild>
            <Button
              className="md:hidden"
              size="icon"
              variant="ghost"
              aria-label={t("Menu")}
            >
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent aria-describedby={undefined}>
            <SheetHeader>
              <SheetTitle><BrandLogo /></SheetTitle>
            </SheetHeader>
            <div className="grid gap-3 p-5">
              {customer ? (
                <>
                  <strong>{customer.name}</strong>
                  {accountPrimaryLinks.map((item) => (
                    <SheetClose asChild key={item.id}>
                      <Link href={href("account/" + item.id)}>
                        {t(item.label)}
                      </Link>
                    </SheetClose>
                  ))}
                  <Button variant="outline" onClick={() => void signOut()}>
                    <LogOut size={16} />
                    {t("Sign out")}
                  </Button>
                </>
              ) : (
                <>
                  <SheetClose asChild>
                    <Button onClick={() => openAuth("login")}>
                      {t("Sign In")}
                    </Button>
                  </SheetClose>
                  <SheetClose asChild>
                    <Button
                      variant="outline"
                      onClick={() => openAuth("register")}
                    >
                      {t("Create an account")}
                    </Button>
                  </SheetClose>
                </>
              )}
              <SheetClose asChild>
                <Link href={href("help")}>{t("Help")}</Link>
              </SheetClose>
            </div>
          </SheetContent>
        </Sheet>
      </div>
      <nav
        aria-label={t("Main navigation")}
        className="hidden border-t md:block"
      >
        <div className="mx-auto flex max-w-[1440px] gap-7 px-8">
          {services.map(([id, en, th, zh]) => (
            <Link
              key={id}
              className="py-3 text-sm font-semibold hover:underline"
              href={href(id === "activities" ? "activities" : "?service=" + id + "#travel-booking")}
            >
              {locale === "th" ? th : locale === "zh" ? zh : en}
            </Link>
          ))}
        </div>
      </nav>
    </header>
  );
}
export function MobileNavbar() {
  const { t, href } = useRBC();
  const { customer, openAuth } = useCustomerAuth();
  const pathname = usePathname();

  if (accountAreaForPath(pathname) !== "customer") return null;
  return (
    <nav
      aria-label={t("Mobile navigation")}
      className="fixed inset-x-0 bottom-0 z-40 flex justify-around border-t bg-card/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      {[
        [Search, "Search", ""],
        [Heart, "Saved", "account/saved"],
        [CalendarDays, "Bookings", "account/bookings"],
        [UserRound, "Customer account", "account/profile"],
      ].map(([Icon, label, url]) => {
        const I = Icon as typeof Search;
        const active =
          url === ""
            ? pathname === href() ||
              /^\/(th|en|zh)\/(search|travel)(\/|$)/.test(pathname)
            : url === "account/profile"
              ? /\/account\/(profile|reviews|payments|messages)(\/|$)/.test(
                  pathname,
                )
              : pathname.startsWith(href(String(url)));
        if (url === "account/profile" && !customer) {
          return (
            <button
              key={String(url)}
              type="button"
              onClick={() => openAuth("login", "account/profile")}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-16 min-w-16 flex-col items-center justify-center gap-1 px-2 text-[11px]",
                active ? "font-semibold text-primary" : "text-muted-foreground",
              )}
            >
              <I className="size-5" />
              {t(String(label))}
            </button>
          );
        }
        return (
          <Link
            key={String(url)}
            href={href(String(url))}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-16 min-w-16 flex-col items-center justify-center gap-1 rounded-lg px-2 text-[11px]",
              active ? "font-semibold text-primary" : "text-muted-foreground",
            )}
          >
            <I className="size-5" />
            {t(String(label))}
          </Link>
        );
      })}
    </nav>
  );
}
