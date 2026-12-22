import type { Metadata } from "next";
import {
  createAdminClient,
  isAdminClientConfigured,
} from "@/lib/supabase/admin";
import { AdminProductsClient } from "@/components/admin/AdminProductsClient";
import type { Category, Product } from "@/types/domain";

export const metadata: Metadata = {
  title: "Admin Products",
};

export default async function AdminProductsPage() {
  if (!isAdminClientConfigured()) {
    return (
      <div className="rounded-3xl border border-brown/15 bg-white p-8 text-sm text-ink/75">
        Configure Supabase keys in <code>.env.local</code> to manage products.
      </div>
    );
  }

  const admin = createAdminClient();

  const [{ data: products }, { data: categories }] = await Promise.all([
    admin
      .from("products")
      .select("*, categories(id, name, slug)")
      .order("created_at", { ascending: false }),
    admin.from("categories").select("*").order("sort_order", { ascending: true }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl text-ink">Manage Products</h1>
        <p className="text-sm text-ink/75 mt-1">
          Add, edit, or delete Vbala products, upload images, and adjust stock
          or discounts.
        </p>
      </div>
      <AdminProductsClient
        initialProducts={(products ?? []) as Product[]}
        categories={(categories ?? []) as Category[]}
      />
    </div>
  );
}
