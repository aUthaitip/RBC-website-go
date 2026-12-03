import { getDb } from "./db";
export async function jetRequests(customer?: string) {
  const sql = getDb();
  return sql`select id,origin,destination,departure::text,guests,contact,details,status,offer,price_satang,revision from rbc_go.jet_requests where (${customer ?? null}::uuid is null or customer_id=${customer ?? null}::uuid) order by created_at desc limit 100`;
}
