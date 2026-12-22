"use client";

import Link from "next/link";
import { useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { Category } from "@/types/domain";

interface ShopFilterControlsProps {
  categories: Category[];
  activeCategory?: string;
  activePrice?: string;
  activeSort?: string;
  activeQuery?: string;
}

function buildFilterUrl(
  base: {
    category?: string;
    price?: string;
    sort?: string;
    q?: string;
  },
  overrides: Record<string, string | undefined>
) {
  const sp = new URLSearchParams();
  const merged = { ...base, ...overrides };
  Object.entries(merged).forEach(([k, v]) => {
    if (v) sp.set(k, v);
  });
  const qs = sp.toString();
  return qs ? `/shop?${qs}` : "/shop";
}

function FilterBody({
  categories,
  activeCategory,
  activePrice,
  activeSort,
  activeQuery,
  onSelect,
}: ShopFilterControlsProps & { onSelect?: () => void }) {
  const base = {
    category: activeCategory,
    price: activePrice,
    sort: activeSort,
    q: activeQuery,
  };

  return (
    <div className="space-y-6">
      {/* Categories */}
      <div>
        <h2 className="font-heading text-lg text-ink mb-3">Categories</h2>
        <div className="flex flex-col gap-1.5">
          <Link
            href={buildFilterUrl(base, { category: undefined })}
            onClick={onSelect}
            className={`min-h-[44px] flex items-center rounded-xl px-3.5 text-sm font-medium vbala-transition ${
              !activeCategory
                ? "bg-forest text-white"
                : "bg-cream/60 text-ink hover:bg-beige/60"
            }`}
          >
            All Categories
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={buildFilterUrl(base, { category: cat.slug })}
              onClick={onSelect}
              className={`min-h-[44px] flex items-center rounded-xl px-3.5 text-sm font-medium vbala-transition ${
                activeCategory === cat.slug
                  ? "bg-forest text-white"
                  : "bg-cream/60 text-ink hover:bg-beige/60"
              }`}
            >
              {cat.name}
            </Link>
          ))}
        </div>
      </div>

      {/* Price */}
      <div>
        <h2 className="font-heading text-lg text-ink mb-3">Price</h2>
        <div className="flex flex-col gap-1.5">
          {[
            { key: undefined, label: "All Prices" },
            { key: "under-250", label: "Under ₹250" },
            { key: "250-400", label: "₹250 – ₹400" },
            { key: "above-400", label: "Above ₹400" },
          ].map((opt) => (
            <Link
              key={opt.label}
              href={buildFilterUrl(base, { price: opt.key })}
              onClick={onSelect}
              className={`min-h-[44px] flex items-center rounded-xl px-3.5 text-sm font-medium vbala-transition ${
                activePrice === opt.key
                  ? "bg-brown text-white"
                  : "bg-cream/60 text-ink hover:bg-beige/60"
              }`}
            >
              {opt.label}
            </Link>
          ))}
        </div>
      </div>

      {/* Sort */}
      <div>
        <h2 className="font-heading text-lg text-ink mb-3">Sort By</h2>
        <div className="flex flex-col gap-1.5">
          {[
            { key: "featured", label: "Featured" },
            { key: "price-asc", label: "Price: Low → High" },
            { key: "price-desc", label: "Price: High → Low" },
          ].map((opt) => (
            <Link
              key={opt.key}
              href={buildFilterUrl(base, { sort: opt.key })}
              onClick={onSelect}
              className={`min-h-[44px] flex items-center rounded-xl px-3.5 text-sm font-medium vbala-transition ${
                (activeSort || "featured") === opt.key
                  ? "bg-forest text-white"
                  : "bg-cream/60 text-ink hover:bg-beige/60"
              }`}
            >
              {opt.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export function MobileFilterTrigger(props: ShopFilterControlsProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={() => setOpen(true)}
        className="lg:hidden min-h-[44px] shrink-0"
      >
        <SlidersHorizontal className="h-4 w-4" />
        <span>Filters</span>
      </Button>

      {/* Mobile Bottom Sheet */}
      {open && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex items-end bg-ink/50 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Shop filters"
        >
          <div className="w-full max-h-[82vh] overflow-y-auto rounded-t-3xl bg-white p-6 pb-10 shadow-2xl">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-beige">
              <h2 className="font-heading text-2xl text-ink">
                Filter &amp; Sort
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close filters"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-brown/20 text-ink cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <FilterBody {...props} onSelect={() => setOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}

export function LaptopFilterSidebar(props: ShopFilterControlsProps) {
  return (
    <aside className="hidden lg:block lg:col-span-3 rounded-3xl border border-brown/15 bg-white p-5 sticky top-24">
      <FilterBody {...props} />
    </aside>
  );
}
