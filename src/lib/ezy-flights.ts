const airports = {
  HHQ: { code: "HHQ", en: "Hua Hin", th: "หัวหิน", zh: "华欣" },
  UTP: { code: "UTP", en: "U-Tapao", th: "อู่ตะเภา", zh: "乌塔堡" },
  URT: { code: "URT", en: "Surat Thani", th: "สุราษฎร์ธานี", zh: "素叻他尼" },
} as const;

export const ezyAirports = Object.values(airports);

export const ezyPublishedFares = [
  {
    from: airports.UTP,
    to: airports.HHQ,
    baht: 2900,
    source:
      "https://news.ezyairlines.com/fly-direct-from-u-tapao-to-hua-hin-for-only-thb-2900/",
  },
  {
    from: airports.HHQ,
    to: airports.URT,
    baht: 3900,
    source:
      "https://news.ezyairlines.com/fly-direct-from-hua-hin-to-surat-thani-for-only-thb-3900/",
  },
] as const;

export function airportCity(input: string) {
  const key = input.trim().toLowerCase();
  return (
    ezyAirports.find((airport) =>
      Object.values(airport).some((name) => name.toLowerCase() === key),
    )?.en ?? input.trim()
  );
}
