import type { Metadata } from "next";
import {
  createAdminClient,
  isAdminClientConfigured,
} from "@/lib/supabase/admin";
import {
  AdminReviewsClient,
  type AdminReviewRow,
} from "@/components/admin/AdminReviewsClient";

export const metadata: Metadata = {
  title: "Admin Reviews",
};

export default async function AdminReviewsPage() {
  if (!isAdminClientConfigured()) {
    return (
      <div className="rounded-3xl border border-brown/15 bg-white p-8 text-sm text-ink/75">
        Configure Supabase keys in <code>.env.local</code> to manage reviews.
      </div>
    );
  }

  const admin = createAdminClient();
  const { data: reviews } = await admin
    .from("reviews")
    .select("id, rating, comment, created_at, products(name), profiles(full_name)")
    .order("created_at", { ascending: false });

  const rows: AdminReviewRow[] = (reviews ?? []).map((r) => {
    const prod = r.products as { name?: string } | null;
    const prof = r.profiles as { full_name?: string | null } | null;
    return {
      id: r.id as string,
      rating: r.rating as number,
      comment: r.comment as string | null,
      created_at: r.created_at as string,
      product_name: prod?.name ?? "Product",
      reviewer_name: prof?.full_name || "Customer",
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl text-ink">Product Reviews</h1>
        <p className="text-sm text-ink/75 mt-1">
          View and moderate verified customer reviews across all products.
        </p>
      </div>
      <AdminReviewsClient initialReviews={rows} />
    </div>
  );
}
