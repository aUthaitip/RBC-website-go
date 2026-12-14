"use client";

import { useActionState } from "react";
import Image from "next/image";
import { createTranslator } from "@/lib/i18n";
import type { CruiseProfile } from "@/lib/server/river-cruise-profiles";
import { PhotoPicker } from "./photo-picker";
import { StaffSubmit } from "./submit-button";

export function CruiseProfileForm({
  name,
  locale,
  profile,
  photoUrl,
  save,
}: {
  name: string;
  locale: string;
  profile: CruiseProfile;
  photoUrl?: string;
  save: (previous: string, form: FormData) => Promise<string>;
}) {
  const t = createTranslator(locale);
  const [message, action] = useActionState(save, "");
  return (
    <details className="rounded-lg border p-4">
      <summary className="cursor-pointer font-semibold">{name}</summary>
      <form action={action} className="ops-editor mt-4 grid gap-4">
        <input type="hidden" name="cruiseId" value={profile.cruise_id} />
        <input type="hidden" name="revision" value={profile.revision} />
        <div className="ops-fields">
          <label>
            {t("Cruise description")}
            <textarea
              name="description"
              rows={4}
              maxLength={3000}
              defaultValue={profile.description}
            />
          </label>
          <label>
            {t("Standard adult fare (THB)")}
            <input
              name="basePrice"
              type="number"
              min=".01"
              max="1000000"
              step=".01"
              defaultValue={
                profile.base_price_satang === null
                  ? ""
                  : profile.base_price_satang / 100
              }
            />
          </label>
          <label>
            {t("Cruise cover photo")}
            <PhotoPicker name="photo" locale={locale} />
          </label>
        </div>
        {photoUrl && (
          <div className="flex flex-wrap items-center gap-4">
            <Image
              unoptimized
              src={photoUrl}
              width={180}
              height={100}
              alt={name}
              className="h-24 w-40 rounded object-cover"
            />
            <label>
              <input type="checkbox" name="removePhoto" />{" "}
              {t("Remove cover photo")}
            </label>
          </div>
        )}
        <footer>
          <StaffSubmit>{t("Save cruise details")}</StaffSubmit>
        </footer>
        {message && <p role="status">{t(message)}</p>}
      </form>
    </details>
  );
}
