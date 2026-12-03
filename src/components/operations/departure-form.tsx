"use client";

import { useActionState, type ReactNode } from "react";
import { createTranslator } from "@/lib/i18n";

export function DepartureForm({
  action,
  locale,
  children,
}: {
  action: (previous: string, data: FormData) => Promise<string>;
  locale: string;
  children: ReactNode;
}) {
  const t = createTranslator(locale);
  const [message, submit] = useActionState(action, "");
  return (
    <form
      action={submit}
      className="ops-panel ops-editor"
      onSubmit={(event) => {
        const form = event.currentTarget;
        const field = (name: string) =>
          form.elements.namedItem(name) as HTMLInputElement;
        const start = field("time"),
          end = field("end"),
          ages = field("ages"),
          fare = field("childPrice");
        const photo = field("photo");
        const errors: [HTMLInputElement, boolean, string][] = [
          [
            start,
            Date.parse(start.value + "+07:00") <= Date.now(),
            "Choose a future departure time.",
          ],
          [end, end.value <= start.value, "Arrival must be after departure."],
          [
            ages,
            !!fare.value && !ages.value.trim(),
            "Enter the ages eligible for this fare.",
          ],
          [
            fare,
            !!ages.value.trim() && !fare.value,
            "Enter the child fare for these ages.",
          ],
          [
            photo,
            (photo.files?.[0]?.size ?? 0) > 5 * 1024 * 1024,
            "Choose a photo up to 5 MB.",
          ],
        ];
        for (const [input, invalid, key] of errors) {
          if (invalid) {
            event.preventDefault();
            input.setCustomValidity(t(key));
            input.reportValidity();
            input.setCustomValidity("");
            return;
          }
        }
      }}
    >
      {children}
      {message && (
        <p role="status" className="ops-note">
          {t(message)}
        </p>
      )}
    </form>
  );
}
