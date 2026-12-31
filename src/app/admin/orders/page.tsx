import type { Metadata } from "next";
import {
  createAdminClient,
  isAdminClientConfigured,
} from "@/lib/supabase/admin";
import {
  AdminOrdersClient,
  type AdminOrderWithDetails,
} from "@/components/admin/AdminOrdersClient";

export const metadata: Metadata = {
  title: "Admin Orders",
};

export default async function AdminOrdersPage() {
  if (!isAdminClientConfigured()) {
    return (
      <div className="rounded-3xl border border-brown/15 bg-white p-8 text-sm text-ink/75">
        Configure Supabase keys in <code>.env.local</code> to manage orders.
      </div>
    );
  }

  const admin = createAdminClient();
  const [{ data: orders }, { data: authUsersData }] = await Promise.all([
    admin
      .from("orders")
      .select(
        "*, order_items(id, product_name, quantity, unit_price_paise, line_total_paise)"
      )
      .order("created_at", { ascending: false }),
    admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
  ]);

  const emailById = new Map<string, string>();
  for (const u of authUsersData?.users ?? []) {
    if (u.email) emailById.set(u.id, u.email);
  }

  const enrichedOrders: AdminOrderWithDetails[] = (orders ?? []).map((o) => ({
    ...(o as AdminOrderWithDetails),
    customer_email: emailById.get(o.user_id as string) ?? null,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-3xl text-ink">
            All User Orders &amp; Tracking
          </h1>
          <p className="text-sm text-ink/75 mt-1">
            View every customer order, ordered items, payment IDs, shipping
            addresses, and update tracking.
          </p>
        </div>
        <a
          href="/api/admin/export?type=orders"
          className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-forest/30 bg-white px-4 py-2 text-sm font-semibold text-forest hover:bg-beige/40 vbala-transition"
        >
          Export Orders CSV
        </a>
      </div>
      <AdminOrdersClient initialOrders={enrichedOrders} />
    </div>
  );
}
