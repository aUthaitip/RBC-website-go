"use client";
import { useFormStatus } from "react-dom";
import type { ButtonHTMLAttributes } from "react";
import { LoaderCircle } from "lucide-react";
export function StaffSubmit({
  children,
  className = "",
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  const { pending } = useFormStatus();
  return (
    <button
      {...props}
      type="submit"
      disabled={disabled || pending}
      aria-busy={pending}
      className={`staff-action ${className}`}
    >
      {children}
      {pending && (
        <LoaderCircle
          aria-hidden="true"
          size={15}
          className="staff-spinner motion-safe:animate-spin"
        />
      )}
    </button>
  );
}
