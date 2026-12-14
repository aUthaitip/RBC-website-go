import { getDb } from "@/lib/server/db";
import { riverCruises } from "@/lib/river-cruises";

export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (
    !process.env.DATABASE_URL ||
    !riverCruises.some((cruise) => cruise.id === id)
  )
    return new Response(null, { status: 404 });
  const [row] =
    await getDb()`select photo from rbc_go.river_cruise_profiles where cruise_id = ${id} and photo is not null`;
  if (!row) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(row.photo), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, no-cache",
    },
  });
}
