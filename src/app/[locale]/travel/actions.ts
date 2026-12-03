"use server";
import { currentAccount } from "@/lib/server/auth";
import { reserveTrip } from "@/lib/server/travel-inventory";
import type { TravelQuery } from "@/lib/travel";
export async function bookTravel(
  q: TravelQuery,
  id: string,
  flight: string,
  hotel: string,
  total: number,
) {
  const account = await currentAccount();
  if (!account) return false;
  return reserveTrip(account.id, id, q, flight, hotel, total);
}
