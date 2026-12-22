import type { Metadata } from "next";
import {
  createAdminClient,
  isAdminClientConfigured,
} from "@/lib/supabase/admin";
import { AdminOrdersClient } from "@/components/admin/AdminOrdersClient";
import type { Order } from "@/types/domain";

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
  const { data: orders } = await admin
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl text-ink">Orders &amp; Tracking</h1>
        <p className="text-sm text-ink/75 mt-1">
          Update order statuses, payment states, and courier tracking numbers.
        </p>
      </div>
      <AdminOrdersClient initialOrders={(orders ?? []) as Order[]} />
    </div>
  );
}
