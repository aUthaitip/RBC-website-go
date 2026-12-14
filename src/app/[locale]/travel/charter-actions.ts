"use server";
import { getDb } from "@/lib/server/db";
import { currentAccount } from "@/lib/server/auth";
import { currentStaff } from "@/lib/server/staff-auth";
import { validCharterTrip } from "@/lib/server/travel-inventory";
import { redirect } from "next/navigation";

export async function updateCharter(form: FormData) {
  const read = (k: string) => String(form.get(k) ?? "").trim(),
    op = read("operation"),
    id = read("id"),
    locale = ["en", "zh"].includes(read("locale")) ? read("locale") : "th";
  const customer = await currentAccount();
  if (!customer || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id))
    throw new Error("Invalid request");
  const sql = getDb(),
    revision = Number(read("revision"));
  if (op === "request") {
    const service = read("service"),
      from = read("from"),
      to = read("to"),
      start = read("start"),
      guests = Number(read("guests")),
      contact = read("contact"),
      details = read("details");
    if (
      !validCharterTrip({ service, from, to, start, end: "", guests }) ||
      !/^\S+@\S+\.\S+$/.test(contact) ||
      contact.length > 254 ||
      details.length > 1000
    )
      throw new Error("Check your route or contact details");
    await sql`insert into rbc_go.jet_requests(id,customer_id,service,origin,destination,departure,guests,contact,details) values(${id},${customer.id},${service},${from},${to},${start},${guests},${contact},${details}) on conflict(id) do nothing`;
  } else if (op === "offer") {
    if (!(await currentStaff())) throw new Error("Staff access required");
    const offer = read("offer"),
      price = Math.round(Number(read("price")) * 100);
    if (
      !offer ||
      offer.length > 2000 ||
      !Number.isSafeInteger(price) ||
      price <= 0
    )
      throw new Error("Check the offer");
    const [updated] =
      await sql`update rbc_go.jet_requests set offer=${offer},price_satang=${price},status='offered',revision=revision+1 where id=${id} and status='requested' and revision=${revision} returning service`;
    redirect(
      `/${locale}/operations/travel${updated ? "?service=" + updated.service : ""}`,
    );
  } else if (op === "accept" || op === "revise") {
    const note = read("details");
    if (op === "revise" && (!note || note.length > 1000))
      throw new Error("Describe the requested change");
    await sql`update rbc_go.jet_requests set status=${op === "accept" ? "confirmed" : "requested"},details=case when ${op}='revise' then ${note} else details end,revision=revision+1 where id=${id} and customer_id=${customer.id} and revision=${revision} and status='offered'`;
  } else throw new Error("Invalid operation");
  redirect(`/${locale}/account/bookings`);
}
