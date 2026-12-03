"use client";

import { type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Navbar, MobileNavbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Toaster } from "@/components/ui/sonner";
import { useRBC } from "@/components/rbc/provider";
import { Notice } from "@/components/rbc/common";

import { accountAreaForPath } from "@/lib/account-area";

export function SiteShell({ children }: { children: ReactNode }) {
  const { t, locale, state, storageError } = useRBC();
  const pathname = usePathname();

  if (accountAreaForPath(pathname) === "operations") {
    return (
      <>
        {children}
        <Toaster position="top-center" richColors />
      </>
    );
  }
  return (
    <>
      <a
        href="#main"
        className="sr-only rounded bg-primary p-3 text-primary-foreground focus:not-sr-only focus:absolute focus:z-50"
      >
        {t("Skip to content")}
      </a>
      <Navbar />
      {storageError && (
        <div className="mx-auto max-w-7xl p-4">
          <Notice title="Your browser preferences could not be saved." error />
        </div>
      )}
      {state.currency !== "THB" && (
        <p className="bg-muted px-4 py-2 text-center text-xs text-muted-foreground">
          {state.currency} ·{" "}
          {locale === "th"
            ? "ราคาโดยประมาณตามอัตรา ECB วันที่ 27 พ.ย. 2026 ชำระจริงเป็นบาทไทย"
            : locale === "zh"
              ? "按欧洲央行 2026-11-27 参考汇率估算，以泰铢结算。"
              : "Estimated at ECB rates dated 27 Nov 2026. Billed in THB."}
        </p>
      )}
      <main id="main" className="min-h-[65vh]">
        {children}
      </main>
      <Footer />
      <MobileNavbar />
      <Toaster position="top-center" richColors />
    </>
  );
}
