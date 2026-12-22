import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Search } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ProductCard } from "@/components/ui/ProductCard";
import {
  LaptopFilterSidebar,
  MobileFilterTrigger,
} from "@/components/shop/ShopFilterSheet";
import {
  getCategories,
  getProducts,
  type ShopFilterParams,
} from "@/lib/catalog/queries";

export const metadata: Metadata = {
  title: "Shop Cow Dung Products",
  description:
    "Browse Vbala diyas, havan cups, dhoop & incense, planters, garden manure, and handmade decor.",
};

interface ShopPageProps {
  searchParams: Promise<{
    category?: string;
    q?: string;
    price?: string;
    sort?: string;
  }>;
}

async function ShopContent({ searchParams }: ShopPageProps) {
  const params = await searchParams;
  const filters: ShopFilterParams = {
    category: params.category || undefined,
    q: params.q || undefined,
    price:
      params.price === "under-250" ||
      params.price === "250-400" ||
      params.price === "above-400"
        ? params.price
        : undefined,
    sort:
      params.sort === "price-asc" ||
      params.sort === "price-desc" ||
      params.sort === "featured"
        ? params.sort
        : "featured",
  };

  const [categories, products] = await Promise.all([
    getCategories(),
    getProducts(filters),
  ]);

  return (
    <>
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-brown/15">
        <div>
          <Badge variant="beige">Vbala Storefront</Badge>
          <h1 className="mt-2 font-heading text-3xl sm:text-4xl text-ink">
            Shop Handcrafted Collection
          </h1>
          <p className="mt-1 text-sm text-ink/75">
            Items marked &ldquo;Sample&rdquo; are sample catalog entries.
          </p>
        </div>

        {/* Search + Mobile Filter Trigger */}
        <div className="flex items-center gap-2 w-full lg:w-auto">
          <form action="/shop" method="GET" className="flex gap-2 flex-1 lg:w-80">
            {filters.category && (
              <input type="hidden" name="category" value={filters.category} />
            )}
            {filters.price && (
              <input type="hidden" name="price" value={filters.price} />
            )}
            {filters.sort && (
              <input type="hidden" name="sort" value={filters.sort} />
            )}
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-brown/60" />
              <input
                type="search"
                name="q"
                defaultValue={filters.q ?? ""}
                placeholder="Search diyas, dhoop..."
                aria-label="Search Vbala products"
                className="w-full min-h-[44px] rounded-full border border-brown/25 bg-white pl-10 pr-4 py-2 text-base text-ink focus:border-forest focus:outline-none"
              />
            </div>
            <Button type="submit" variant="primary" className="min-h-[44px]">
              Go
            </Button>
          </form>

          <MobileFilterTrigger
            categories={categories}
            activeCategory={filters.category}
            activePrice={filters.price}
            activeSort={filters.sort}
            activeQuery={filters.q}
          />
        </div>
      </div>

      {/* Laptop: Sidebar + 4-col Grid | Mobile: 2-col Grid */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <LaptopFilterSidebar
          categories={categories}
          activeCategory={filters.category}
          activePrice={filters.price}
          activeSort={filters.sort}
          activeQuery={filters.q}
        />

        <div className="lg:col-span-9">
          {products.length === 0 ? (
            <div className="rounded-3xl border border-brown/15 bg-white p-10 text-center space-y-3">
              <p className="font-heading text-2xl text-ink">
                No matching Vbala products found
              </p>
              <p className="text-sm text-ink/75">
                Try clearing your search or switching filters.
              </p>
              <Link href="/shop" className="inline-block pt-2">
                <Button variant="outline">Reset Filters</Button>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={{
                    id: product.id,
                    slug: product.slug,
                    name: product.name,
                    category: product.categories?.name ?? "Vbala Craft",
                    pricePaise: product.price_paise,
                    discountPercent: product.discount_percent,
                    isSample: product.is_sample,
                    subtitle: product.description,
                    imageUrl: product.images?.[0] ?? null,
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default function ShopPage({ searchParams }: ShopPageProps) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6">
        <Suspense
          fallback={
            <div className="py-16 text-center text-ink/70">
              Loading Vbala catalog...
            </div>
          }
        >
          <ShopContent searchParams={searchParams} />
        </Suspense>
      </main>
      <Footer />
      <WhatsAppButton />
    </div>
  );
}
