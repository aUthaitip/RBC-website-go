import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export default async function Page() {
  const locale = (await cookies()).get("rbc_go_language")?.value;
  redirect(locale === "th" || locale === "zh" ? `/${locale}` : "/en");
}
