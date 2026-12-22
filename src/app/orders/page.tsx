import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import type { Metadata } from "next";
import { Package } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { createClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { formatINR } from "@/lib/utils/format";
import type { Order } from "@/types/domain";

export const metadata: Metadata = {
  title: "My Orders",
  description: "View and track your Vbala orders.",
};

async function OrdersListContent() {
  if (!isSupabaseServerConfigured()) {
    return (
      <div className="rounded-3xl border border-brown/15 bg-white p-10 text-center space-y-3">
        <p className="font-heading text-2xl text-ink">
          Supabase is not configured yet
        </p>
        <p className="text-sm text-ink/75">
          Add your Supabase keys in <code>.env.local</code> to view customer
          orders.
        </p>
      </div>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/orders");
  }

  const { data: orders } = await supabase
    .from("orders")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const list = (orders ?? []) as Order[];

  if (list.length === 0) {
    return (
      <div className="rounded-3xl border border-brown/15 bg-white p-12 text-center space-y-4">
        <Package className="h-12 w-12 text-brown/60 mx-auto" />
        <h2 className="font-heading text-2xl text-ink">No Vbala orders yet</h2>
        <p className="text-sm text-ink/75">
          Once you place an order, you can track its status and delivery here.
        </p>
        <Link href="/shop" className="inline-block pt-2">
          <Button variant="primary" size="lg">
            Start Shopping
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {list.map((order) => (
        <Link
          key={order.id}
          href={`/orders/${order.id}`}
          className="block rounded-2xl border border-brown/15 bg-white p-5 hover:border-forest vbala-transition"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-heading text-xl text-ink">
                {order.order_number}
              </p>
              <p className="text-xs text-ink/65">
                Placed on{" "}
                {new Date(order.created_at).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </p>
            </div>

            <div className="flex items-center gap-3">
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
              <span className="font-bold text-forest">
                {formatINR(order.total_paise)}
              </span>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}

export default function OrdersPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="pb-6 border-b border-brown/15 mb-8">
          <h1 className="font-heading text-3xl sm:text-4xl text-ink">
            My Vbala Orders
          </h1>
          <p className="text-sm text-ink/75 mt-1">
            Track shipments and review delivered items.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="py-12 text-center text-ink/70">
              Loading your orders...
            </div>
          }
        >
          <OrdersListContent />
        </Suspense>
      </main>
      <Footer />
      <WhatsAppButton />
    </div>
  );
}
