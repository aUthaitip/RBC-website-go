import { getDb } from "./db";

export type CruiseProfile = {
  cruise_id: string;
  description: string;
  base_price_satang: number | null;
  has_photo: boolean;
  revision: number;
};

export async function cruiseProfiles(): Promise<CruiseProfile[]> {
  if (!process.env.DATABASE_URL) return [];
  return getDb()<CruiseProfile[]>`
    select cruise_id, description, base_price_satang, photo is not null as has_photo, revision
    from rbc_go.river_cruise_profiles`;
}

export function cruisePhotoUrl(profile?: CruiseProfile) {
  return profile?.has_photo
    ? `/api/cruise-photos/${profile.cruise_id}?v=${profile.revision}`
    : undefined;
}
