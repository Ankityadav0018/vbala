"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { CreditCard, Lock, Truck } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";
import { Button } from "@/components/ui/Button";
import {
  clearLocalCart,
  getLocalCart,
  subscribeCart,
} from "@/lib/store/local-cart";
import { formatINR, getDiscountedPaise } from "@/lib/utils/format";

const FREE_SHIPPING_THRESHOLD_PAISE = 49900;
const FLAT_SHIPPING_PAISE = 4900;
const EMPTY: ReturnType<typeof getLocalCart> = [];

interface RazorpayWindow extends Window {
  Razorpay?: new (options: Record<string, unknown>) => {
    open: () => void;
  };
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (
      typeof window !== "undefined" &&
      (window as RazorpayWindow).Razorpay
    ) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  const router = useRouter();
  const items = useSyncExternalStore(subscribeCart, getLocalCart, () => EMPTY);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [pincode, setPincode] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"razorpay" | "cod">(
    "razorpay"
  );
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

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

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (items.length === 0) {
      setError("Your cart is empty.");
      return;
    }

    const payload = {
      items: items.map((i) => ({
        productId: i.productId,
        quantity: i.quantity,
      })),
      shippingAddress: {
        full_name: fullName,
        phone,
        line1,
        line2: line2 || undefined,
        city,
        state,
        pincode,
      },
    };

    setLoading(true);
    try {
      if (paymentMethod === "cod") {
        const res = await fetch("/api/checkout/cod", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          orderId?: string;
          error?: string;
        };
        if (!res.ok || !data.orderId) {
          setError(data.error || "Could not place COD order.");
          return;
        }
        clearLocalCart();
        router.push(`/orders/${data.orderId}?success=1`);
        return;
      }

      // Razorpay Test Mode flow
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        setError("Failed to load Razorpay Checkout. Check your connection.");
        return;
      }

      const res = await fetch("/api/checkout/razorpay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        keyId?: string;
        razorpayOrderId?: string;
        amountPaise?: number;
        orderId?: string;
        orderNumber?: string;
        error?: string;
      };

      if (!res.ok || !data.razorpayOrderId || !data.orderId) {
        setError(data.error || "Unable to initialize Razorpay payment.");
        return;
      }

      const RzpConstructor = (window as RazorpayWindow).Razorpay;
      if (!RzpConstructor) {
        setError("Razorpay SDK unavailable.");
        return;
      }

      const rzp = new RzpConstructor({
        key: data.keyId,
        amount: data.amountPaise,
        currency: "INR",
        name: "Vbala",
        description: `Order ${data.orderNumber ?? ""}`,
        order_id: data.razorpayOrderId,
        prefill: {
          name: fullName,
          contact: phone,
        },
        theme: {
          color: "#1F4D36",
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await fetch("/api/checkout/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderId: data.orderId,
              ...response,
            }),
          });
          const verifyData = (await verifyRes.json()) as {
            ok?: boolean;
            error?: string;
          };
          if (!verifyRes.ok || !verifyData.ok) {
            setError(
              verifyData.error ||
                "Payment verification failed. Contact Vbala support."
            );
            return;
          }
          clearLocalCart();
          router.push(`/orders/${data.orderId}?success=1`);
        },
      });
      rzp.open();
    } catch {
      setError("Unexpected checkout error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6">
        <div className="pb-6 border-b border-brown/15 mb-8">
          <h1 className="font-heading text-3xl sm:text-4xl text-ink">
            Vbala Checkout
          </h1>
          <p className="text-sm text-ink/75 mt-1">
            All prices and stock are verified on the server before order
            confirmation.
          </p>
        </div>

        {items.length === 0 ? (
          <div className="rounded-3xl border border-brown/15 bg-white p-10 text-center space-y-4">
            <p className="font-heading text-2xl text-ink">Your cart is empty</p>
            <Link href="/shop" className="inline-block">
              <Button variant="primary">Browse Vbala Products</Button>
            </Link>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
          >
            <div className="lg:col-span-7 space-y-6">
              {error && (
                <div
                  role="alert"
                  className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800"
                >
                  {error}
                </div>
              )}

              <section className="rounded-3xl border border-brown/15 bg-white p-6 sm:p-7 space-y-4">
                <h2 className="font-heading text-2xl text-ink">
                  Shipping Address (India)
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-ink mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full rounded-xl border border-brown/25 bg-cream/40 px-4 py-2.5 text-ink focus:border-forest focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-ink mb-1">
                      10-Digit Mobile *
                    </label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={10}
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="9876543210"
                      className="w-full min-h-[44px] rounded-xl border border-brown/25 bg-cream/40 px-4 py-2.5 text-base text-ink focus:border-forest focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-ink mb-1">
                    Address Line 1 *
                  </label>
                  <input
                    type="text"
                    required
                    value={line1}
                    onChange={(e) => setLine1(e.target.value)}
                    placeholder="House / Flat No., Street, Locality"
                    className="w-full rounded-xl border border-brown/25 bg-cream/40 px-4 py-2.5 text-ink focus:border-forest focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-ink mb-1">
                    Landmark / Address Line 2
                  </label>
                  <input
                    type="text"
                    value={line2}
                    onChange={(e) => setLine2(e.target.value)}
                    className="w-full rounded-xl border border-brown/25 bg-cream/40 px-4 py-2.5 text-ink focus:border-forest focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-ink mb-1">
                      City *
                    </label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full rounded-xl border border-brown/25 bg-cream/40 px-4 py-2.5 text-ink focus:border-forest focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-ink mb-1">
                      State *
                    </label>
                    <input
                      type="text"
                      required
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                      className="w-full rounded-xl border border-brown/25 bg-cream/40 px-4 py-2.5 text-ink focus:border-forest focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-ink mb-1">
                      Pincode *
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={6}
                      required
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      placeholder="302001"
                      className="w-full min-h-[44px] rounded-xl border border-brown/25 bg-cream/40 px-4 py-2.5 text-base text-ink focus:border-forest focus:outline-none"
                    />
                  </div>
                </div>
              </section>

              <section className="rounded-3xl border border-brown/15 bg-white p-6 sm:p-7 space-y-4">
                <h2 className="font-heading text-2xl text-ink">
                  Payment Method
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label
                    className={`flex items-start gap-3 rounded-2xl border p-4 cursor-pointer vbala-transition ${
                      paymentMethod === "razorpay"
                        ? "border-forest bg-beige/40"
                        : "border-brown/20"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="razorpay"
                      checked={paymentMethod === "razorpay"}
                      onChange={() => setPaymentMethod("razorpay")}
                      className="mt-1 accent-forest"
                    />
                    <div>
                      <span className="flex items-center gap-1.5 font-semibold text-ink">
                        <CreditCard className="h-4 w-4 text-forest" />
                        Razorpay (Test Mode)
                      </span>
                      <span className="text-xs text-ink/70 block mt-0.5">
                        UPI, Cards, Netbanking
                      </span>
                    </div>
                  </label>

                  <label
                    className={`flex items-start gap-3 rounded-2xl border p-4 cursor-pointer vbala-transition ${
                      paymentMethod === "cod"
                        ? "border-forest bg-beige/40"
                        : "border-brown/20"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="cod"
                      checked={paymentMethod === "cod"}
                      onChange={() => setPaymentMethod("cod")}
                      className="mt-1 accent-forest"
                    />
                    <div>
                      <span className="flex items-center gap-1.5 font-semibold text-ink">
                        <Truck className="h-4 w-4 text-brown" />
                        Cash on Delivery
                      </span>
                      <span className="text-xs text-ink/70 block mt-0.5">
                        Pay in cash when delivered
                      </span>
                    </div>
                  </label>
                </div>
              </section>
            </div>

            <aside className="lg:col-span-5 rounded-3xl border border-brown/15 bg-white p-6 space-y-4">
              <h2 className="font-heading text-2xl text-ink">
                Items ({items.reduce((s, i) => s + i.quantity, 0)})
              </h2>
              <ul className="divide-y divide-beige text-sm">
                {items.map((item) => (
                  <li
                    key={item.productId}
                    className="py-2.5 flex justify-between gap-2"
                  >
                    <span>
                      {item.name} × {item.quantity}
                    </span>
                    <span className="font-semibold shrink-0">
                      {formatINR(
                        getDiscountedPaise(
                          item.pricePaise,
                          item.discountPercent
                        ) * item.quantity
                      )}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="space-y-1.5 text-sm border-t border-beige pt-3">
                <div className="flex justify-between">
                  <span className="text-ink/75">Subtotal</span>
                  <span>{formatINR(subtotalPaise)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink/75">Shipping</span>
                  <span className="text-forest font-semibold">
                    {shippingPaise === 0 ? "Free" : formatINR(shippingPaise)}
                  </span>
                </div>
              </div>
              <div className="flex justify-between text-lg font-bold text-ink border-t border-beige pt-3">
                <span>Total</span>
                <span className="text-forest">{formatINR(totalPaise)}</span>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={loading}
                className="w-full"
              >
                <Lock className="h-4 w-4" />
                {loading
                  ? "Processing..."
                  : paymentMethod === "razorpay"
                    ? `Pay ${formatINR(totalPaise)} via Razorpay`
                    : `Place COD Order (${formatINR(totalPaise)})`}
              </Button>
            </aside>
          </form>
        )}
      </main>
      <Footer />
      <WhatsAppButton />
    </div>
  );
}
