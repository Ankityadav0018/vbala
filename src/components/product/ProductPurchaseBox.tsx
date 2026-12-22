"use client";

import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { Check, Heart, Minus, Plus, ShoppingBag, Zap } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  addToLocalCart,
  getLocalWishlist,
  subscribeWishlist,
  toggleLocalWishlist,
} from "@/lib/store/local-cart";

interface ProductPurchaseBoxProps {
  product: {
    id: string;
    slug: string;
    name: string;
    category: string;
    pricePaise: number;
    discountPercent: number;
    stock: number;
    isSample: boolean;
  };
}

export function ProductPurchaseBox({ product }: ProductPurchaseBoxProps) {
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const wishlisted = useSyncExternalStore(
    subscribeWishlist,
    () => getLocalWishlist().includes(product.id),
    () => false
  );

  const outOfStock = product.stock <= 0;

  function addItem() {
    if (outOfStock) return;
    addToLocalCart(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        category: product.category,
        pricePaise: product.pricePaise,
        discountPercent: product.discountPercent,
        isSample: product.isSample,
      },
      qty
    );
  }

  function handleAdd() {
    addItem();
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  }

  function handleBuyNow() {
    if (outOfStock) return;
    addItem();
    router.push("/checkout");
  }

  return (
    <>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center rounded-full border border-brown/25 bg-white px-1.5 py-1">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
              className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-beige/60 cursor-pointer"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-10 text-center font-semibold text-ink">
              {qty}
            </span>
            <button
              type="button"
              onClick={() =>
                setQty((q) => Math.min(product.stock || 10, q + 1))
              }
              aria-label="Increase quantity"
              className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-beige/60 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <Button
            variant="outline"
            size="lg"
            aria-pressed={wishlisted}
            onClick={() => toggleLocalWishlist(product.id)}
            className="min-h-[44px]"
          >
            <Heart className={`h-5 w-5 ${wishlisted ? "fill-current" : ""}`} />
            <span>{wishlisted ? "Saved" : "Wishlist"}</span>
          </Button>
        </div>

        {/* Desktop / Laptop inline actions */}
        <div className="hidden lg:flex items-center gap-3">
          <Button
            variant="primary"
            size="lg"
            disabled={outOfStock}
            onClick={handleAdd}
            className="flex-1 min-h-[44px]"
          >
            {added ? (
              <>
                <Check className="h-5 w-5" />
                Added to Cart
              </>
            ) : (
              <>
                <ShoppingBag className="h-5 w-5" />
                {outOfStock ? "Out of Stock" : "Add to Cart"}
              </>
            )}
          </Button>
          <Button
            variant="accent"
            size="lg"
            disabled={outOfStock}
            onClick={handleBuyNow}
            className="flex-1 min-h-[44px]"
          >
            <Zap className="h-5 w-5" />
            Buy Now
          </Button>
        </div>

        <p className="text-xs text-ink/70">
          {outOfStock
            ? "Currently out of stock."
            : `${product.stock} units available • Cash on Delivery & Razorpay supported`}
        </p>
      </div>

      {/* Mobile sticky Add to Cart + Buy Now bar flush above the 64px bottom nav */}
      <div
        style={{ bottom: "64px" }}
        className="lg:hidden fixed inset-x-0 z-30 border-t border-brown/20 bg-white/95 backdrop-blur-md px-3 py-2.5 shadow-lg"
      >
        <div className="grid grid-cols-2 gap-2.5 max-w-[1200px] mx-auto">
          <Button
            variant="primary"
            disabled={outOfStock}
            onClick={handleAdd}
            className="min-h-[44px] w-full text-sm"
          >
            {added ? (
              <>
                <Check className="h-4 w-4" />
                Added
              </>
            ) : (
              <>
                <ShoppingBag className="h-4 w-4" />
                Add to Cart
              </>
            )}
          </Button>
          <Button
            variant="accent"
            disabled={outOfStock}
            onClick={handleBuyNow}
            className="min-h-[44px] w-full text-sm"
          >
            <Zap className="h-4 w-4" />
            Buy Now
          </Button>
        </div>
      </div>
    </>
  );
}
