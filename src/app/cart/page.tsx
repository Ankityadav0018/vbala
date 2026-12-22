"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  clearLocalCart,
  getLocalCart,
  removeFromLocalCart,
  subscribeCart,
  updateLocalCartQuantity,
} from "@/lib/store/local-cart";
import { formatINR, getDiscountedPaise } from "@/lib/utils/format";

const FREE_SHIPPING_THRESHOLD_PAISE = 49900;
const FLAT_SHIPPING_PAISE = 4900;
const EMPTY: ReturnType<typeof getLocalCart> = [];

export default function CartPage() {
  const items = useSyncExternalStore(
    subscribeCart,
    getLocalCart,
    () => EMPTY
  );

  const subtotalPaise = items.reduce(
    (sum, item) =>
      sum +
      getDiscountedPaise(item.pricePaise, item.discountPercent) * item.quantity,
    0
  );
  const shippingPaise =
    subtotalPaise === 0 || subtotalPaise >= FREE_SHIPPING_THRESHOLD_PAISE
      ? 0
      : FLAT_SHIPPING_PAISE;
  const totalPaise = subtotalPaise + shippingPaise;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-[1200px] px-4 py-10 sm:px-6">
        <div className="flex items-center justify-between gap-4 pb-6 border-b border-brown/15">
          <div>
            <h1 className="font-heading text-3xl sm:text-4xl text-ink">
              Your Vbala Cart
            </h1>
            <p className="text-sm text-ink/75 mt-1">
              Free shipping across India on orders of ₹499 or more.
            </p>
          </div>
          {items.length > 0 && (
            <button
              type="button"
              onClick={clearLocalCart}
              className="text-sm font-medium text-brown hover:underline cursor-pointer"
            >
              Clear Cart
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-brown/15 bg-white p-12 text-center space-y-4">
            <ShoppingBag className="h-12 w-12 text-brown/60 mx-auto" />
            <h2 className="font-heading text-2xl text-ink">
              Your cart is empty
            </h2>
            <p className="text-sm text-ink/75">
              Explore Vbala diyas, havan cups, dhoop, planters, and garden
              manure.
            </p>
            <Link href="/shop" className="inline-block pt-2">
              <Button variant="primary" size="lg">
                Continue Shopping
              </Button>
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 space-y-4">
              {items.map((item) => {
                const unitFinal = getDiscountedPaise(
                  item.pricePaise,
                  item.discountPercent
                );
                return (
                  <div
                    key={item.productId}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-brown/15 bg-white p-5"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-brown">
                          {item.category}
                        </span>
                        {item.isSample && <Badge variant="beige">Sample</Badge>}
                      </div>
                      <Link
                        href={`/product/${item.slug}`}
                        className="font-heading text-xl text-ink hover:text-forest block"
                      >
                        {item.name}
                      </Link>
                      <p className="text-sm font-semibold text-forest">
                        {formatINR(unitFinal)} each
                      </p>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4">
                      <div className="inline-flex items-center rounded-full border border-brown/25 bg-cream/40 px-1.5 py-0.5">
                        <button
                          type="button"
                          aria-label={`Decrease quantity of ${item.name}`}
                          onClick={() =>
                            updateLocalCartQuantity(
                              item.productId,
                              item.quantity - 1
                            )
                          }
                          className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-beige cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center text-sm font-semibold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase quantity of ${item.name}`}
                          onClick={() =>
                            updateLocalCartQuantity(
                              item.productId,
                              item.quantity + 1
                            )
                          }
                          className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-beige cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <span className="w-20 text-right font-bold text-ink">
                        {formatINR(unitFinal * item.quantity)}
                      </span>

                      <button
                        type="button"
                        aria-label={`Remove ${item.name}`}
                        onClick={() => removeFromLocalCart(item.productId)}
                        className="p-2 text-brown/70 hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <aside className="lg:col-span-4 rounded-3xl border border-brown/15 bg-white p-6 space-y-4">
              <h2 className="font-heading text-2xl text-ink">Order Summary</h2>
              <div className="space-y-2 text-sm border-b border-beige pb-4">
                <div className="flex justify-between">
                  <span className="text-ink/75">Subtotal</span>
                  <span className="font-semibold">
                    {formatINR(subtotalPaise)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink/75">Shipping</span>
                  <span className="font-semibold text-forest">
                    {shippingPaise === 0 ? "Free" : formatINR(shippingPaise)}
                  </span>
                </div>
              </div>
              <div className="flex justify-between text-lg font-bold text-ink">
                <span>Estimated Total</span>
                <span className="text-forest">{formatINR(totalPaise)}</span>
              </div>
              <p className="text-xs text-ink/70">
                Final prices &amp; stock are verified on the Vbala server at
                checkout.
              </p>
              <Link href="/checkout" className="block">
                <Button variant="primary" size="lg" className="w-full">
                  Proceed to Checkout
                </Button>
              </Link>
            </aside>
          </div>
        )}
      </main>
      <Footer />
      <WhatsAppButton />
    </div>
  );
}
