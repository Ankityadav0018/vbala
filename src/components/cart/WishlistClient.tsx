"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ProductCard } from "@/components/ui/ProductCard";
import { getLocalWishlist, subscribeWishlist } from "@/lib/store/local-cart";
import type { Product } from "@/types/domain";

const EMPTY_IDS: string[] = [];

export function WishlistClient({ products }: { products: Product[] }) {
  const wishlistIds = useSyncExternalStore(
    subscribeWishlist,
    getLocalWishlist,
    () => EMPTY_IDS
  );

  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));

  if (savedProducts.length === 0) {
    return (
      <div className="rounded-3xl border border-brown/15 bg-white p-12 text-center space-y-4">
        <Heart className="h-12 w-12 text-brown/60 mx-auto" />
        <h2 className="font-heading text-2xl text-ink">
          No saved items yet
        </h2>
        <p className="text-sm text-ink/75">
          Tap the heart icon on any Vbala product to save it here.
        </p>
        <Link href="/shop" className="inline-block pt-2">
          <Button variant="primary" size="lg">
            Browse Vbala Shop
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
      {savedProducts.map((product) => (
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
  );
}
