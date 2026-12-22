"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Check, Heart, ShoppingBag } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { formatINR, getDiscountedPaise } from "@/lib/utils/format";
import {
  addToLocalCart,
  getLocalWishlist,
  subscribeWishlist,
  toggleLocalWishlist,
} from "@/lib/store/local-cart";

export interface ProductCardData {
  id: string;
  slug: string;
  name: string;
  category: string;
  pricePaise: number;
  discountPercent?: number;
  isSample?: boolean;
  subtitle?: string;
  imageUrl?: string | null;
}

interface ProductCardProps {
  product: ProductCardData;
}

export function ProductCard({ product }: ProductCardProps) {
  const discount = product.discountPercent ?? 0;
  const finalPrice = getDiscountedPaise(product.pricePaise, discount);
  const [added, setAdded] = useState(false);
  const wishlisted = useSyncExternalStore(
    subscribeWishlist,
    () => getLocalWishlist().includes(product.id),
    () => false
  );

  function handleAddToCart() {
    addToLocalCart({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      category: product.category,
      pricePaise: product.pricePaise,
      discountPercent: discount,
      isSample: product.isSample !== false,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  }

  return (
    <article className="flex flex-col bg-white border border-brown/15 rounded-t-[999px] rounded-b-2xl p-2 sm:p-3 pb-3 sm:pb-4 shadow-sm hover:shadow-md vbala-transition min-w-0">
      {/* Arched-top visual frame */}
      <Link
        href={`/product/${product.slug}`}
        className="relative block aspect-[4/4.5] w-full overflow-hidden arch-card-media bg-beige/60 border border-brown/10"
      >
        {product.imageUrl ? (
          <Image
            src={product.imageUrl}
            alt={product.name}
            fill
            sizes="(max-width: 1023px) 46vw, 24vw"
            loading="lazy"
            className="object-cover"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-3 sm:p-5 text-center bg-gradient-to-b from-beige/70 via-cream to-beige/80">
            <span
              aria-hidden="true"
              className="mb-2 flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full border border-brown/25 bg-white/80 text-forest shadow-inner"
            >
              <svg
                viewBox="0 0 48 48"
                className="h-7 w-7 sm:h-8 sm:w-8"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M24 9C24 9 29 14.5 29 18.5C29 21.26 26.76 23.5 24 23.5C21.24 23.5 19 21.26 19 18.5C19 14.5 24 9 24 9Z"
                  fill="#E9A23B"
                />
                <path
                  d="M10 27C10 34.18 16.27 39 24 39C31.73 39 38 34.18 38 27H10Z"
                  fill="#7A4E2D"
                />
                <path
                  d="M13 27H35C35 28.66 30.07 30 24 30C17.93 30 13 28.66 13 27Z"
                  fill="#1F4D36"
                />
              </svg>
            </span>
            <span className="text-[10px] sm:text-xs font-medium uppercase tracking-wider text-brown line-clamp-1">
              {product.category}
            </span>
          </div>
        )}

        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1 pointer-events-none">
          {product.isSample !== false && (
            <Badge variant="beige" className="text-[10px] sm:text-xs shadow-xs">
              Sample
            </Badge>
          )}
          {discount > 0 && (
            <Badge
              variant="accent"
              className="ml-auto text-[10px] sm:text-xs shadow-xs"
            >
              -{discount}%
            </Badge>
          )}
        </div>
      </Link>

      {/* Details */}
      <div className="flex flex-1 flex-col justify-between pt-3 px-1">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-brown/80 line-clamp-1">
            {product.category}
          </p>
          <Link href={`/product/${product.slug}`} className="mt-0.5 block">
            <h3 className="font-heading text-base sm:text-lg leading-snug text-ink hover:text-forest vbala-transition line-clamp-2">
              {product.name}
            </h3>
          </Link>
        </div>

        <div className="mt-3 pt-2.5 border-t border-beige flex flex-col gap-2">
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="text-base sm:text-lg font-bold text-forest">
              {formatINR(finalPrice)}
            </span>
            {discount > 0 && (
              <span className="text-xs sm:text-sm text-ink/50 line-through">
                {formatINR(product.pricePaise)}
              </span>
            )}
          </div>

          {/* Always-visible 44x44px touch targets (no hover-only actions) */}
          <div className="flex items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={() => toggleLocalWishlist(product.id)}
              aria-label={`Save ${product.name} to wishlist`}
              aria-pressed={wishlisted}
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border vbala-transition cursor-pointer ${
                wishlisted
                  ? "border-brown bg-brown text-white"
                  : "border-brown/20 text-brown hover:bg-beige/60"
              }`}
            >
              <Heart className={`h-4 w-4 ${wishlisted ? "fill-current" : ""}`} />
            </button>
            <button
              type="button"
              onClick={handleAddToCart}
              aria-label={`Add ${product.name} to cart`}
              className={`flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-full px-2.5 text-xs sm:text-sm font-semibold vbala-transition cursor-pointer ${
                added
                  ? "bg-accent text-ink"
                  : "bg-forest text-white hover:bg-forest/90"
              }`}
            >
              {added ? (
                <>
                  <Check className="h-4 w-4 shrink-0" />
                  <span>Added</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="h-4 w-4 shrink-0" />
                  <span>Add</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
