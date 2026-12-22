import type { Metadata } from "next";
import {
  createAdminClient,
  isAdminClientConfigured,
} from "@/lib/supabase/admin";
import { formatINR } from "@/lib/utils/format";
import { Badge } from "@/components/ui/Badge";

export const metadata: Metadata = {
  title: "Admin Analytics",
};

export default async function AdminAnalyticsPage() {
  if (!isAdminClientConfigured()) {
    return (
      <div className="rounded-3xl border border-brown/15 bg-white p-8">
        <h1 className="font-heading text-2xl text-ink">
          Vbala Admin Setup Required
        </h1>
        <p className="mt-2 text-sm text-ink/75">
          Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
          <code>SUPABASE_SERVICE_ROLE_KEY</code> in <code>.env.local</code> to
          load live analytics.
        </p>
      </div>
    );
  }

  const admin = createAdminClient();

  const [
    { data: orders },
    { count: productCount },
    { count: customerCount },
    { count: enquiryCount },
  ] = await Promise.all([
    admin
      .from("orders")
      .select("id, order_number, status, payment_status, total_paise, created_at")
      .order("created_at", { ascending: false }),
    admin.from("products").select("*", { count: "exact", head: true }),
    admin
      .from("profiles")
      .select("*", { count: "exact", head: true })
      .eq("role", "customer"),
    admin
      .from("enquiries")
      .select("*", { count: "exact", head: true })
      .eq("status", "new"),
  ]);

  const orderList = orders ?? [];
  const totalRevenuePaise = orderList
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + ((o.total_paise as number) ?? 0), 0);

  const pendingOrders = orderList.filter(
    (o) => o.status === "pending" || o.status === "confirmed"
  ).length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-heading text-3xl text-ink">
          Vbala Sales Analytics
        </h1>
        <p className="text-sm text-ink/75 mt-1">
          Live store metrics from Supabase Postgres.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-brown/15 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-brown">
            Total Revenue
          </p>
          <p className="mt-2 font-heading text-3xl text-forest">
            {formatINR(totalRevenuePaise)}
          </p>
        </div>
        <div className="rounded-2xl border border-brown/15 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-brown">
            Total Orders
          </p>
          <p className="mt-2 font-heading text-3xl text-ink">
            {orderList.length}
          </p>
          <p className="text-xs text-ink/65 mt-1">
            {pendingOrders} pending/confirmed
          </p>
        </div>
        <div className="rounded-2xl border border-brown/15 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-brown">
            Catalog Products
          </p>
          <p className="mt-2 font-heading text-3xl text-ink">
            {productCount ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-brown/15 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-brown">
            Customers / New Enquiries
          </p>
          <p className="mt-2 font-heading text-3xl text-ink">
            {customerCount ?? 0} / {enquiryCount ?? 0}
          </p>
        </div>
      </div>

      <section className="rounded-3xl border border-brown/15 bg-white p-6">
        <h2 className="font-heading text-2xl text-ink mb-4">Recent Orders</h2>
        {orderList.length === 0 ? (
          <p className="text-sm text-ink/70">No orders placed yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-beige text-brown">
                  <th className="py-2 pr-4">Order #</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Payment</th>
                  <th className="py-2 pr-4">Total</th>
                  <th className="py-2">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-beige/60">
                {orderList.slice(0, 10).map((o) => (
                  <tr key={o.id as string}>
                    <td className="py-3 pr-4 font-semibold text-ink">
                      {o.order_number as string}
                    </td>
                    <td className="py-3 pr-4">
                      <Badge variant="beige">
                        {(o.status as string).toUpperCase()}
                      </Badge>
                    </td>
                    <td className="py-3 pr-4 text-ink/75">
                      {o.payment_status as string}
                    </td>
                    <td className="py-3 pr-4 font-semibold text-forest">
                      {formatINR(o.total_paise as number)}
                    </td>
                    <td className="py-3 text-ink/70">
                      {new Date(o.created_at as string).toLocaleDateString(
                        "en-IN"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
