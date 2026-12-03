import Link from "next/link";
import { CarFront, ChevronDown, Plus } from "lucide-react";
import { notFound } from "next/navigation";
import { currentStaff } from "@/lib/server/staff-auth";
import { getDb } from "@/lib/server/db";
import type { PartnerListing } from "@/lib/server/listings";
import { ListingForm } from "@/components/partner/listing-form";
import { createTranslator } from "@/lib/i18n";

export default async function ListingsPage({
  params,
  searchParams,
}: {
  searchParams: Promise<{ category?: string; add?: string }>;
  params: Promise<{ locale: string }>;
}) {
  const staff = await currentStaff();
  if (staff?.role !== "admin") notFound();
  const { locale } = await params;
  const t = createTranslator(locale);
  const { category: selected, add } = await searchParams;
  const category =
    selected === "cars" || selected === "boats" ? selected : null;
  const listings = await getDb()<PartnerListing[]>`
    select l.id,l.title,l.category,l.description,l.location_text,l.capacity,
      l.base_price_satang::text,l.deposit_satang::text,l.status,l.feedback,l.created_at
    from rbc_go.listings l join rbc_go.partners p on p.id=l.partner_id
    where p.status='active' and (${category}::text is null or l.category=${category}) order by l.created_at desc`;
  const path = `/${locale}/operations/listings`;
  const query = category ? `?category=${category}` : "";
  return (
    <main className="ops-page">
      <header
        className={`ops-hero ${category === "boats" ? "ops-yachts" : "ops-cars"}`}
      >
        <h1>
          {t(
            category
              ? category === "cars"
                ? "Cars"
                : "Boats and yachts"
              : "Vehicle listings",
          )}
        </h1>
        <p>{t("Manage vehicle details, photos and starting prices.")}</p>
      </header>
      <section className="ops-panel">
        <div className="ops-toolbar">
          <h2>
            {t("Vehicle inventory")} <small>{listings.length}</small>
          </h2>
          <Link
            className="staff-action"
            href={
              add
                ? path + query
                : path + query + (query ? "&" : "?") + "add=1#vehicle-form"
            }
          >
            {!add && <Plus size={16} />}
            {t(add ? "Close form" : "Add a vehicle")}
          </Link>
        </div>
        <nav className="ops-tabs" aria-label={t("Category")}>
          {[
            [null, "All vehicles"],
            ["cars", "Cars"],
            ["boats", "Boats and yachts"],
          ].map(([value, label]) => (
            <Link
              key={label}
              aria-current={value === category ? "page" : undefined}
              href={path + (value ? "?category=" + value : "")}
            >
              {t(label!)}
            </Link>
          ))}
        </nav>
        {add === "1" && (
          <div id="vehicle-form">
            <ListingForm
              locale={locale}
              initialCategory={category ?? undefined}
              admin
            />
          </div>
        )}
        {!listings.length && !add && (
          <div className="ops-empty">
            <CarFront size={30} aria-hidden="true" />
            <strong>{t("No vehicles listed yet")}</strong>
            <p>
              {t("Add a vehicle with its photos, capacity and starting price.")}
            </p>
          </div>
        )}
        {listings.map((listing) => (
          <details key={listing.id} className="ops-item">
            <summary>
              <div>
                <strong>{listing.title}</strong>
                <span>
                  {listing.location_text} · {t(listing.status)}
                </span>
              </div>
              <ChevronDown size={18} />
            </summary>
            <ListingForm locale={locale} listing={listing} admin />
          </details>
        ))}
      </section>
    </main>
  );
}
