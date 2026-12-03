export type TravelOffer = {
  id: string;
  kind: "flight" | "hotel";
  title: string;
  origin: string;
  destination: string;
  starts_on: string;
  ends_on: string;
  capacity: number;
  available: number;
  price_satang: string;
  package_satang: string;
};
export type TravelQuery = {
  service: string;
  from: string;
  to: string;
  start: string;
  end: string;
  guests: number;
};

export function tripPrice(
  flight: TravelOffer | undefined,
  hotel: TravelOffer | undefined,
  guests: number,
) {
  const rooms = hotel ? Math.ceil(guests / hotel.capacity) : 0;
  const fare = Number(flight?.price_satang ?? 0) * guests;
  const separate = fare + Number(hotel?.price_satang ?? 0) * rooms;
  return {
    rooms,
    separate,
    total:
      fare +
      Number((flight ? hotel?.package_satang : hotel?.price_satang) ?? 0) *
        rooms,
  };
}

export type HomePackage = {
  flight_id: string;
  hotel_id: string;
  flight: string;
  hotel: string;
  origin: string;
  destination: string;
  start: string;
  end: string;
  nights: number;
  separate: string;
  total: string;
};
