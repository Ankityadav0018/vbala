import Link from "next/link";
import {
  ArrowRight,
  Award,
  HandHeart,
  Leaf,
  ShieldCheck,
  Sparkles,
  Sprout,
  Truck,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ProductCard } from "@/components/ui/ProductCard";
import { NewsletterForm } from "@/components/home/NewsletterForm";
import { getCategories, getProducts } from "@/lib/catalog/queries";
import type { Product } from "@/types/domain";

function toCardData(p: Product) {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    category: p.categories?.name ?? "Vbala Craft",
    pricePaise: p.price_paise,
    discountPercent: p.discount_percent,
    isSample: p.is_sample,
    subtitle: p.description,
    imageUrl: p.images?.[0] ?? null,
  };
}

export default async function HomePage() {
  const [categories, allProducts] = await Promise.all([
    getCategories(),
    getProducts(),
  ]);

  const featured = allProducts.filter((p) => p.is_featured).slice(0, 6);
  const bestSellers = allProducts.filter((p) => p.is_best_seller).slice(0, 3);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* 1. Hero */}
        <section className="relative overflow-hidden border-b border-brown/15 bg-gradient-to-b from-beige/60 via-cream to-cream">
          <div className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7 space-y-6">
                <Badge variant="forest">Vbala • Rooted in Rural India</Badge>
                <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl text-ink leading-[1.12]">
                  Sacred Craft &amp; Earthy Living,{" "}
                  <span className="text-forest">Handcrafted by Vbala</span>
                </h1>
                <p className="max-w-xl text-base sm:text-lg text-ink/80 leading-relaxed">
                  From sun-dried Panchagavya diyas and sambrani havan cups to
                  breathable planters and garden manure, every Vbala piece is
                  shaped with care by Indian village artisans.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link href="/shop">
                    <Button variant="primary" size="lg">
                      Explore Collection
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link href="/bulk-enquiry">
                    <Button variant="outline" size="lg">
                      Bulk &amp; Temple Orders
                    </Button>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5 flex justify-center">
                <div className="w-full max-w-sm rounded-t-[999px] rounded-b-3xl border border-brown/20 bg-white p-5 shadow-md">
                  <div className="arch-card-media aspect-[4/4.5] bg-gradient-to-b from-forest via-forest/95 to-brown flex flex-col items-center justify-center p-8 text-center text-cream">
                    <span className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-cream/10 border border-accent/40">
                      <Sparkles className="h-10 w-10 text-accent" />
                    </span>
                    <p className="font-heading text-3xl text-cream">
                      Vbala Craft
                    </p>
                    <p className="mt-2 text-sm text-beige/90">
                      Small-batch • Sun-dried • Artisan-made
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Categories Strip */}
        <section className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <h2 className="font-heading text-2xl sm:text-3xl text-ink">
              Shop by Category
            </h2>
            <Link
              href="/shop"
              className="text-sm font-semibold text-forest hover:underline"
            >
              View all categories →
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/shop?category=${category.slug}`}
                className="flex flex-col items-center justify-center rounded-t-full rounded-b-xl border border-brown/15 bg-white px-3 py-5 text-center hover:border-forest hover:bg-beige/40 vbala-transition"
              >
                <span className="font-heading text-base text-ink">
                  {category.name}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* 3. Featured Products */}
        <section className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <Badge variant="accent">Sample Catalog</Badge>
              <h2 className="mt-2 font-heading text-3xl sm:text-4xl text-ink">
                Featured Vbala Craft
              </h2>
              <p className="mt-1 text-sm sm:text-base text-ink/75">
                Sample products and prices are clearly marked as samples until
                your live inventory is added.
              </p>
            </div>
            <Link
              href="/shop"
              className="text-sm font-semibold text-forest hover:underline"
            >
              Browse full shop →
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {featured.map((product) => (
              <ProductCard key={product.id} product={toCardData(product)} />
            ))}
          </div>
        </section>

        {/* 4. Best Sellers */}
        {bestSellers.length > 0 && (
          <section className="bg-beige/40 border-y border-brown/15">
            <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:px-8">
              <div className="mb-8">
                <Badge variant="brown">Popular Picks</Badge>
                <h2 className="mt-2 font-heading text-3xl text-ink">
                  Vbala Best Sellers
                </h2>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
                {bestSellers.map((product) => (
                  <ProductCard key={product.id} product={toCardData(product)} />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 5. Our Story */}
        <section className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-4">
              <Badge variant="forest">Our Story</Badge>
              <h2 className="font-heading text-3xl sm:text-4xl text-ink">
                Preserving Rural Craftsmanship with Dignity
              </h2>
              <p className="text-base text-ink/80 leading-relaxed">
                Vbala began with a simple observation: rural gaushalas and
                women-led self-help groups in India have preserved traditional
                methods of shaping cow dung into diyas, havan cups, and garden
                pots for generations.
              </p>
              <p className="text-base text-ink/80 leading-relaxed">
                We work directly with artisan clusters to ensure fair wages,
                clean sun-drying yards, and protective packaging so every Vbala
                order reaches your home intact.
              </p>
              <Link href="/about" className="inline-block pt-2">
                <Button variant="outline">Read Vbala&apos;s Story</Button>
              </Link>
            </div>

            <div className="lg:col-span-6 grid grid-cols-2 gap-4">
              <div className="rounded-2xl bg-white p-6 border border-brown/15">
                <HandHeart className="h-7 w-7 text-forest mb-3" />
                <h3 className="font-heading text-xl text-ink">
                  Artisan-Made
                </h3>
                <p className="mt-1 text-sm text-ink/75">
                  Hand-molded and sun-dried in small batches.
                </p>
              </div>
              <div className="rounded-2xl bg-white p-6 border border-brown/15">
                <Award className="h-7 w-7 text-brown mb-3" />
                <h3 className="font-heading text-xl text-ink">
                  Honest Sourcing
                </h3>
                <p className="mt-1 text-sm text-ink/75">
                  Transparent ingredient lists on every pack.
                </p>
              </div>
              <div className="rounded-2xl bg-white p-6 border border-brown/15 col-span-2">
                <Sprout className="h-7 w-7 text-forest mb-3" />
                <h3 className="font-heading text-xl text-ink">
                  Circular Materials
                </h3>
                <p className="mt-1 text-sm text-ink/75">
                  Our planters and diyas are made from natural agricultural
                  by-products designed to return gently to soil after use.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 6. Why Us & Sustainability */}
        <section className="border-t border-brown/15 bg-forest text-cream">
          <div className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <Badge variant="accent">Why Vbala</Badge>
              <h2 className="mt-3 font-heading text-3xl sm:text-4xl text-cream">
                Thoughtful Packaging, Honest Craft
              </h2>
              <p className="mt-2 text-beige/90">
                No exaggerated claims—just carefully crafted traditional items
                packed in recyclable paperboard with reliable Indian delivery.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="rounded-2xl bg-cream/10 border border-cream/15 p-6">
                <Leaf className="h-7 w-7 text-accent mb-3" />
                <h3 className="font-heading text-xl text-cream">
                  Sun-Dried Process
                </h3>
                <p className="mt-1 text-sm text-beige/85">
                  Naturally cured under sunlight without synthetic binders.
                </p>
              </div>
              <div className="rounded-2xl bg-cream/10 border border-cream/15 p-6">
                <Truck className="h-7 w-7 text-accent mb-3" />
                <h3 className="font-heading text-xl text-cream">
                  Pan-India Shipping
                </h3>
                <p className="mt-1 text-sm text-beige/85">
                  Pay securely via Razorpay or Cash on Delivery across India.
                </p>
              </div>
              <div className="rounded-2xl bg-cream/10 border border-cream/15 p-6">
                <ShieldCheck className="h-7 w-7 text-accent mb-3" />
                <h3 className="font-heading text-xl text-cream">
                  Verified Reviews Only
                </h3>
                <p className="mt-1 text-sm text-beige/85">
                  Every product review on Vbala is restricted to verified
                  customers with delivered orders.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 7. Verified Reviews Policy Notice */}
        <section className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-brown/15 bg-white p-8 text-center max-w-3xl mx-auto">
            <Badge variant="beige">Verified Buyers Only</Badge>
            <h2 className="mt-3 font-heading text-2xl sm:text-3xl text-ink">
              Real Feedback, Zero Fake Reviews
            </h2>
            <p className="mt-2 text-sm sm:text-base text-ink/75">
              Vbala never publishes placeholder or synthetic customer reviews.
              Once your order is delivered, you can share a verified review
              directly on any product page.
            </p>
          </div>
        </section>

        {/* 8. Newsletter */}
        <section className="border-t border-brown/15 bg-beige/60">
          <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 text-center space-y-4">
            <h2 className="font-heading text-3xl text-ink">
              Join the Vbala Circle
            </h2>
            <p className="text-sm sm:text-base text-ink/80 max-w-lg mx-auto">
              Receive seasonal festival collection updates and bulk dispatch
              schedules from Vbala.
            </p>
            <NewsletterForm />
          </div>
        </section>
      </main>

      <Footer />
      <WhatsAppButton />
    </div>
  );
}
