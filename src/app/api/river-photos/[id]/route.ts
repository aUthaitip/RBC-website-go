import { getDb } from "@/lib/server/db";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (
    !process.env.DATABASE_URL ||
    !/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(id)
  )
    return new Response(null, { status: 404 });
  const [row] =
    await getDb()`select boat_photo from rbc_go.river_departures where id=${id} and boat_photo is not null`;
  if (!row) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(row.boat_photo), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public,max-age=86400",
    },
  });
}
