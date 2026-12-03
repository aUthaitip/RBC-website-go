import Image from "next/image";

export function BrandLogo({ className = "w-28" }: { className?: string }) {
  return (
    <Image
      src="/images/rbc-go-wordmark.png"
      alt="RBC GO"
      width={1531}
      height={500}
      sizes="(max-width: 639px) 112px, 144px"
      className={`inline-block h-auto align-middle ${className}`}
    />
  );
}
