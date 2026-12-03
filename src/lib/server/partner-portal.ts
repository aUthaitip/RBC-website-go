import { notFound } from "next/navigation";
// Partner actions can also arrive from an old tab after the portal closes.
export function requirePartnerPortal() {
  notFound();
}
