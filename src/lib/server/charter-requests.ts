import { getDb } from "./db";
export async function charterRequests(
  customer?: string,
  service?: "boat" | "jet",
) {
  const sql = getDb();
  return sql`select id,service,origin,destination,departure::text,guests,contact,details,status,offer,price_satang,revision from rbc_go.jet_requests where (${customer ?? null}::uuid is null or customer_id=${customer ?? null}::uuid) and (${service ?? null}::text is null or service=${service ?? null}) order by created_at desc limit 100`;
}
