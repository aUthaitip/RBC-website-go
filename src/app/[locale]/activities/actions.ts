"use server";
import { currentAccount } from "@/lib/server/auth";
import { reserveRiverTickets } from "@/lib/server/river-tickets";
import { revalidatePath } from "next/cache";

export async function bookRiver(
  reference: string,
  departure: string,
  quantity: number,
  unitPrice: number,
  children = 0,
  childPrice = 0,
) {
  const account = await currentAccount();
  if (!account) return false;
  const booked = await reserveRiverTickets(
    account.id,
    reference,
    departure,
    quantity,
    unitPrice,
    children,
    childPrice,
  );
  if (booked) revalidatePath("/[locale]/account/[tab]", "page");
  return booked;
}
