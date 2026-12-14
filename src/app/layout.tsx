import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/noto-sans-thai";
import "./globals.css";
export const metadata: Metadata = {
  title: {
    default: "RBC GO · Flights, stays & private trips",
    template: "%s · RBC GO",
  },
  description:
    "จองเที่ยวบิน EZY Airlines ที่พัก และแพ็กเกจเที่ยวบินพร้อมที่พัก เช่ารถ เหมาลำเรือยอชต์ และขอราคาเครื่องบินส่วนตัวกับ RBC GO",
  robots: {
    index: process.env.ENABLE_PUBLIC_INDEXING === "true",
    follow: process.env.ENABLE_PUBLIC_INDEXING === "true",
  },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="th" className="antialiased">
      <body>{children}</body>
    </html>
  );
}
