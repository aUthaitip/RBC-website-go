"use client";

import { ImagePlus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createTranslator } from "@/lib/i18n";

export function PhotoPicker({
  locale,
  name,
  multiple = false,
  required = false,
}: {
  locale: string;
  name: string;
  multiple?: boolean;
  required?: boolean;
}) {
  const t = createTranslator(locale);
  const [selection, setSelection] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const form = input.current?.form;
    const reset = () => setSelection("");
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, []);
  return (
    <span className="ops-upload">
      <ImagePlus size={20} aria-hidden="true" />
      <span>{selection || t("Choose photos")}</span>
      <input
        ref={input}
        type="file"
        name={name}
        required={required}
        multiple={multiple}
        accept="image/jpeg,image/png,image/webp"
        onChange={(event) =>
          setSelection(
            Array.from(event.target.files ?? [], (file) => file.name).join(
              ", ",
            ),
          )
        }
      />
    </span>
  );
}
