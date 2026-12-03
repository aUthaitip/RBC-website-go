"use client";
import { useState } from "react";
import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FieldGroup } from "@/components/ui/field";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetClose,
} from "@/components/ui/sheet";
import { categories, type Category } from "@/lib/domain";
import { useRBC } from "./provider";
import { Panel, PageHeading, ChoiceField, TextField, Blank } from "./common";
import { SearchPanel } from "./search-panel";
import type { PublicListing } from "@/lib/server/public-listings";
import { PublishedListingCard } from "@/components/customer/published-listing-card";

export function ExperienceCards() {
  return null;
}

type Filters = { location: string; capacity: string; max: string };
function FiltersForm({
  filters: f,
  setFilters,
}: {
  filters: Filters;
  setFilters: (filters: Filters) => void;
}) {
  const patch = (key: keyof Filters, value: string) =>
    setFilters({ ...f, [key]: value });
  return (
    <FieldGroup>
      <ChoiceField
        label="Location"
        value={f.location}
        onChange={(value) => patch("location", value)}
        options={[
          "All locations",
          "Phuket",
          "Bangkok",
          "Koh Samui",
          "Chiang Mai",
        ]}
      />
      <TextField
        label="Maximum price (THB)"
        type="number"
        min={0}
        value={f.max}
        onChange={(event) => patch("max", event.target.value)}
      />
      <ChoiceField
        label="Passenger capacity"
        value={f.capacity}
        onChange={(value) => patch("capacity", value)}
        options={["1", "2", "4", "6", "8", "12"]}
      />
    </FieldGroup>
  );
}
export function SearchResults({
  category,
  publicListings,
}: {
  category: Category;
  publicListings: PublicListing[];
}) {
  const { state, t, href } = useRBC();
  const initial: Filters = {
    location: state.search.location,
    capacity: String(state.search.guests || 1),
    max: "",
  };
  const [filters, setFilters] = useState<Filters>(initial);
  const [sort, setSort] = useState("Recommended");
  const publicResults = publicListings
    .filter(
      (listing) =>
        (filters.location === "All locations" ||
          listing.location_text
            .toLocaleLowerCase()
            .includes(filters.location.toLocaleLowerCase())) &&
        listing.capacity >= Number(filters.capacity) &&
        (!filters.max ||
          Number(listing.base_price_satang) / 100 <= Number(filters.max)),
    )
    .sort((a, b) =>
      sort === "Price: low to high"
        ? Number(a.base_price_satang) - Number(b.base_price_satang)
        : 0,
    );
  const reset = () =>
    setFilters({
      ...initial,
      location: "All locations",
      capacity: "1",
    });
  return (
    <div className="mx-auto max-w-7xl px-4 py-5 md:py-6">
      <SearchPanel
        compact
        initialCategory={category}
        onSearch={() => setFilters(initial)}
      />
      <div className="mt-5 grid gap-5 lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <Panel
            title="Filters"
            footer={
              <Button variant="outline" className="w-full" onClick={reset}>
                {t("Clear filters")}
              </Button>
            }
          >
            <FiltersForm filters={filters} setFilters={setFilters} />
          </Panel>
        </aside>
        <section className="min-w-0">
          <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <PageHeading
              className="mb-0"
              title={categories.find((c) => c.id === category)!.name}
              description="RBC GO collection"
            />
            <div className="flex shrink-0 items-center gap-3">
              <Sheet>
                <SheetTrigger asChild>
                  <Button className="lg:hidden" variant="outline">
                    <SlidersHorizontal data-icon="inline-start" />
                    {t("Filters")}
                  </Button>
                </SheetTrigger>
                <SheetContent className="overflow-y-auto">
                  <SheetHeader>
                    <SheetTitle>{t("Filters")}</SheetTitle>
                    <SheetDescription>
                      {t("Find your journey")}
                    </SheetDescription>
                  </SheetHeader>
                  <div className="p-5">
                    <FiltersForm filters={filters} setFilters={setFilters} />
                    <Button
                      onClick={reset}
                      variant="outline"
                      className="my-5 w-full"
                    >
                      {t("Clear filters")}
                    </Button>
                    <SheetClose asChild>
                      <Button className="w-full">
                        {t("Show results")} ({publicResults.length})
                      </Button>
                    </SheetClose>
                  </div>
                </SheetContent>
              </Sheet>
              <div className="flex items-center gap-2">
                <span className="hidden shrink-0 text-xs text-muted-foreground sm:block">
                  {t("Sort by")}
                </span>
                <div className="w-44">
                  <ChoiceField
                    label="Sort by"
                    hideLabel
                    value={sort}
                    onChange={setSort}
                    options={["Recommended", "Price: low to high"]}
                  />
                </div>
              </div>
            </div>
          </div>
          {publicResults.length > 0 && (
            <section
              className="mb-8 flex flex-col gap-4"
              aria-label={t("RBC GO collection")}
            >
              {publicResults.map((listing) => (
                <PublishedListingCard key={listing.id} listing={listing} />
              ))}
            </section>
          )}
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <p className="mr-2 text-sm text-muted-foreground">
              {t("RBC GO collection")} · {publicResults.length}{" "}
              {t("results")}
            </p>
            {Object.entries(filters)
              .filter(
                ([k, v]) =>
                  k === "location" &&
                  !["All", "All locations", "all"].includes(String(v)),
              )
              .map(([k, v]) => (
                <Badge key={k} variant="secondary">
                  {t(String(v))}
                </Badge>
              ))}
          </div>
          <div className="flex flex-col gap-5">
            {!publicResults.length ? (
              <Blank
                title="No vehicles match these filters."
                description="Try another location or adjust your filters."
                action={<Button onClick={reset}>{t("Clear filters")}</Button>}
              />
            ) : null}
          </div>
          <p className="mt-6 text-xs leading-6 text-muted-foreground">
            {t(
              "Starting prices are estimates. Review the final total before payment.",
            )}{" "}
            <Link href={href("help")} className="underline">
              {t("Help")}
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
}
