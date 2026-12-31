import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import type { Metadata } from "next";
import { CheckCircle2, ExternalLink } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";
import { Badge } from "@/components/ui/Badge";
import { VerifiedReviewForm } from "@/components/orders/VerifiedReviewForm";
import { createClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { formatINR } from "@/lib/utils/format";
import type { Order, OrderStatus } from "@/types/domain";

export const metadata: Metadata = {
  title: "Order Tracking",
  description: "Track your Vbala order status and shipment details.",
};

const TRACKING_STEPS: OrderStatus[] = [
  "pending",
  "confirmed",
  "packed",
  "shipped",
  "delivered",
];

interface OrderDetailProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ success?: string }>;
}

async function OrderDetailContent({ params, searchParams }: OrderDetailProps) {
  const [{ id }, { success }] = await Promise.all([params, searchParams]);
  const isOrderSuccess = success === "1";

  if (!isSupabaseServerConfigured()) {
    return (
      <div className="rounded-3xl border border-brown/15 bg-white p-10 text-center">
        Supabase is not configured yet in <code>.env.local</code>.
      </div>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=/orders/${id}`);
  }

  const { data: order } = await supabase
    .from("orders")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single<Order>();

  if (!order) notFound();

  const { data: items } = await supabase
    .from("order_items")
    .select("*")
    .eq("order_id", order.id);

  const currentStepIdx = TRACKING_STEPS.indexOf(order.status);

  return (
    <div className="space-y-8">
      {isOrderSuccess && (
        <div
          role="status"
          className="rounded-3xl border border-forest/25 bg-forest/10 p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-6 w-6 text-forest shrink-0 mt-0.5" />
            <div>
              <h2 className="font-heading text-2xl text-forest">
                Order Placed Successfully!
              </h2>
              <p className="text-sm text-ink/80 mt-1">
                Thank you for shopping with Vbala. Your order{" "}
                <span className="font-semibold text-ink">
                  {order.order_number}
                </span>{" "}
                is confirmed and saved in your order history.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/orders"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-forest px-5 py-2.5 text-sm font-semibold text-cream hover:bg-forest/90 vbala-transition"
            >
              View Order History
            </Link>
            <Link
              href="/shop"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-forest/30 bg-white px-5 py-2.5 text-sm font-semibold text-forest hover:bg-beige/40 vbala-transition"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-brown/15">
        <div>
          <Link
            href="/orders"
            className="text-sm font-medium text-forest hover:underline"
          >
            ← Back to My Orders
          </Link>
          <h1 className="mt-2 font-heading text-3xl text-ink">
            Order {order.order_number}
          </h1>
          <p className="text-sm text-ink/70">
            Payment: {order.payment_method.toUpperCase()} ({order.payment_status})
          </p>
        </div>
        <Badge
          variant={
            order.status === "delivered"
              ? "forest"
              : order.status === "cancelled"
                ? "brown"
                : "accent"
          }
        >
          {order.status.toUpperCase()}
        </Badge>
      </div>

      {/* Tracking Timeline */}
      {order.status !== "cancelled" && (
        <section className="rounded-3xl border border-brown/15 bg-white p-6">
          <h2 className="font-heading text-xl text-ink mb-5">
            Shipment Timeline
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {TRACKING_STEPS.map((step, idx) => {
              const reached = currentStepIdx >= idx;
              return (
                <div
                  key={step}
                  className={`rounded-2xl border p-3 text-center ${
                    reached
                      ? "border-forest bg-beige/40 text-forest"
                      : "border-brown/15 text-ink/45"
                  }`}
                >
                  <CheckCircle2
                    className={`h-5 w-5 mx-auto mb-1 ${
                      reached ? "text-forest" : "text-brown/30"
                    }`}
                  />
                  <span className="text-xs font-semibold uppercase tracking-wide">
                    {step}
                  </span>
                </div>
              );
            })}
          </div>

          {order.tracking_number && (
            <div className="mt-5 pt-4 border-t border-beige flex flex-wrap items-center justify-between gap-2 text-sm">
              <span>
                <strong>Tracking Number:</strong> {order.tracking_number}
              </span>
              {order.tracking_url && (
                <a
                  href={order.tracking_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-forest hover:underline"
                >
                  Track Package <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </div>
          )}
        </section>
      )}

      {/* Items & Shipping */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <section className="md:col-span-7 rounded-3xl border border-brown/15 bg-white p-6 space-y-4">
          <h2 className="font-heading text-xl text-ink">Items Ordered</h2>
          <ul className="divide-y divide-beige space-y-3">
            {(items ?? []).map((item) => (
              <li key={item.id as string} className="pt-3 first:pt-0 space-y-3">
                <div className="flex justify-between text-sm">
                  <span>
                    {item.product_name as string} × {item.quantity as number}
                  </span>
                  <span className="font-semibold">
                    {formatINR(item.line_total_paise as number)}
                  </span>
                </div>
                {order.status === "delivered" && (
                  <VerifiedReviewForm
                    productId={item.product_id as string}
                    productName={item.product_name as string}
                    orderId={order.id}
                  />
                )}
              </li>
            ))}
          </ul>
        </section>

        <aside className="md:col-span-5 rounded-3xl border border-brown/15 bg-white p-6 space-y-4 text-sm">
          <h2 className="font-heading text-xl text-ink">Delivery &amp; Total</h2>
          <div className="text-ink/80 space-y-0.5">
            <p className="font-semibold text-ink">
              {order.shipping_address.full_name}
            </p>
            <p>{order.shipping_address.line1}</p>
            {order.shipping_address.line2 && (
              <p>{order.shipping_address.line2}</p>
            )}
            <p>
              {order.shipping_address.city}, {order.shipping_address.state} –{" "}
              {order.shipping_address.pincode}
            </p>
            <p>Phone: {order.shipping_address.phone}</p>
          </div>

          <div className="border-t border-beige pt-3 space-y-1.5">
            <div className="flex justify-between">
              <span className="text-ink/75">Subtotal</span>
              <span>{formatINR(order.subtotal_paise)}</span>
            </div>
            {order.discount_paise > 0 && (
              <div className="flex justify-between text-forest">
                <span>Discount</span>
                <span>-{formatINR(order.discount_paise)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-ink/75">Shipping</span>
              <span>
                {order.shipping_paise === 0
                  ? "Free"
                  : formatINR(order.shipping_paise)}
              </span>
            </div>
            <div className="flex justify-between text-base font-bold text-forest pt-2 border-t border-beige">
              <span>Total</span>
              <span>{formatINR(order.total_paise)}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function OrderDetailPage({
  params,
  searchParams,
}: OrderDetailProps) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <Suspense
          fallback={
            <div className="py-12 text-center text-ink/70">
              Loading order tracking...
            </div>
          }
        >
          <OrderDetailContent params={params} searchParams={searchParams} />
        </Suspense>
      </main>
      <Footer />
      <WhatsAppButton />
    </div>
  );
}
