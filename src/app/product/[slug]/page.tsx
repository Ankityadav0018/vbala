import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Suspense } from "react";
import { ShieldCheck, Star, Truck } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";
import { Badge } from "@/components/ui/Badge";
import { ProductCard } from "@/components/ui/ProductCard";
import { ProductPurchaseBox } from "@/components/product/ProductPurchaseBox";
import {
  getProductBySlug,
  getProducts,
  getVerifiedReviewsForProduct,
} from "@/lib/catalog/queries";
import { formatINR, getDiscountedPaise } from "@/lib/utils/format";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product Not Found" };

  return {
    title: product.name,
    description: product.description,
  };
}

async function ProductDetailContent({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [reviews, relatedAll] = await Promise.all([
    getVerifiedReviewsForProduct(product.id),
    getProducts({ category: product.categories?.slug }),
  ]);

  const related = relatedAll.filter((p) => p.id !== product.id).slice(0, 3);
  const finalPrice = getDiscountedPaise(
    product.price_paise,
    product.discount_percent
  );

  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    "http://localhost:3000";

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    brand: {
      "@type": "Brand",
      name: "Vbala",
    },
    category: product.categories?.name ?? "Cow Dung Products",
    url: `${baseUrl}/product/${product.slug}`,
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: (finalPrice / 100).toFixed(2),
      availability:
        product.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <nav aria-label="Breadcrumb" className="text-sm text-brown mb-6">
        <Link href="/" className="hover:underline">
          Home
        </Link>{" "}
        /{" "}
        <Link href="/shop" className="hover:underline">
          Shop
        </Link>{" "}
        / <span className="text-ink font-medium">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-5">
          <div className="rounded-t-[999px] rounded-b-3xl border border-brown/15 bg-white p-4 sm:p-5 shadow-sm">
            <div className="relative arch-card-media aspect-[4/4.6] overflow-hidden bg-gradient-to-b from-beige/70 via-cream to-beige/80 flex flex-col items-center justify-center p-8 text-center">
              {product.images?.[0] ? (
                <Image
                  src={product.images[0]}
                  alt={product.name}
                  fill
                  priority
                  sizes="(max-width: 1023px) 92vw, 40vw"
                  className="object-cover"
                />
              ) : (
                <>
                  <span className="text-xs font-semibold uppercase tracking-widest text-brown mb-2">
                    {product.categories?.name ?? "Vbala Craft"}
                  </span>
                  <p className="font-heading text-2xl text-forest max-w-xs">
                    {product.name}
                  </p>
                  {product.is_sample && (
                    <Badge variant="beige" className="mt-4">
                      Sample Product
                    </Badge>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="forest">
                {product.categories?.name ?? "Vbala"}
              </Badge>
              {product.is_sample && (
                <Badge variant="accent">Sample Price &amp; Listing</Badge>
              )}
            </div>
            <h1 className="font-heading text-3xl sm:text-4xl text-ink">
              {product.name}
            </h1>
          </div>

          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-bold text-forest">
              {formatINR(finalPrice)}
            </span>
            {product.discount_percent > 0 && (
              <>
                <span className="text-lg text-ink/50 line-through">
                  {formatINR(product.price_paise)}
                </span>
                <Badge variant="accent">Save {product.discount_percent}%</Badge>
              </>
            )}
          </div>

          <p className="text-base text-ink/85 leading-relaxed">
            {product.description}
          </p>

          {product.weight_grams && (
            <p className="text-sm text-brown font-medium">
              Approximate Net Weight: {product.weight_grams} g
            </p>
          )}

          <ProductPurchaseBox
            product={{
              id: product.id,
              slug: product.slug,
              name: product.name,
              category: product.categories?.name ?? "Vbala Craft",
              pricePaise: product.price_paise,
              discountPercent: product.discount_percent,
              stock: product.stock,
              isSample: product.is_sample,
            }}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-brown/15 text-sm">
            <div className="flex items-center gap-2.5 text-ink/80">
              <Truck className="h-5 w-5 text-forest shrink-0" />
              <span>Cushioned pan-India shipping</span>
            </div>
            <div className="flex items-center gap-2.5 text-ink/80">
              <ShieldCheck className="h-5 w-5 text-forest shrink-0" />
              <span>Verified buyer reviews only</span>
            </div>
          </div>
        </div>
      </div>

      <section className="mt-14 pt-10 border-t border-brown/15">
        <h2 className="font-heading text-2xl sm:text-3xl text-ink mb-4">
          Verified Customer Reviews
        </h2>
        {reviews.length === 0 ? (
          <div className="rounded-2xl border border-brown/15 bg-white p-6 text-sm text-ink/75">
            No verified reviews yet for this product. Only Vbala customers with
            a delivered order containing this item can publish a review.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reviews.map((rev) => (
              <article
                key={rev.id}
                className="rounded-2xl border border-brown/15 bg-white p-5 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 text-accent">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  <Badge variant="beige">Verified Buyer</Badge>
                </div>
                <h3 className="font-heading text-lg text-ink">{rev.title}</h3>
                <p className="text-sm text-ink/80">{rev.body}</p>
                <p className="text-xs text-brown">— {rev.reviewer_name}</p>
              </article>
            ))}
          </div>
        )}
      </section>

      {related.length > 0 && (
        <section className="mt-14 pt-10 border-t border-brown/15">
          <h2 className="font-heading text-2xl sm:text-3xl text-ink mb-6">
            More in {product.categories?.name ?? "Vbala"}
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {related.map((p) => (
              <ProductCard
                key={p.id}
                product={{
                  id: p.id,
                  slug: p.slug,
                  name: p.name,
                  category: p.categories?.name ?? "Vbala Craft",
                  pricePaise: p.price_paise,
                  discountPercent: p.discount_percent,
                  isSample: p.is_sample,
                  subtitle: p.description,
                  imageUrl: p.images?.[0] ?? null,
                }}
              />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

export default function ProductDetailPage({ params }: ProductPageProps) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-[1200px] px-4 py-8 pb-24 lg:pb-12 sm:px-6">
        <Suspense
          fallback={
            <div className="py-16 text-center text-ink/70">
              Loading product details...
            </div>
          }
        >
          <ProductDetailContent params={params} />
        </Suspense>
      </main>
      <Footer />
      <WhatsAppButton />
    </div>
  );
}
