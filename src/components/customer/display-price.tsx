"use client";
import { useRBC } from "@/components/rbc/provider";
export function DisplayPrice({ satang }: { satang: number | string }) {
  const { amount } = useRBC();
  return <>{amount(Number(satang) / 100)}</>;
}
