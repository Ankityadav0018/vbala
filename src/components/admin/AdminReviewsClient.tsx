"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";

export interface AdminReviewRow {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  product_name: string;
  reviewer_name: string;
}

export function AdminReviewsClient({
  initialReviews,
}: {
  initialReviews: AdminReviewRow[];
}) {
  const [reviews, setReviews] = useState<AdminReviewRow[]>(initialReviews);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete(id: string) {
    setError(null);
    setDeletingId(id);
    try {
      const res = await fetch(`/api/admin/reviews/${id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Failed to delete review.");
        return;
      }
      setReviews((prev) => prev.filter((r) => r.id !== id));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {reviews.length === 0 ? (
        <div className="rounded-3xl border border-brown/15 bg-white p-8 text-center text-ink/70">
          No customer reviews yet.
        </div>
      ) : (
        <div className="rounded-3xl border border-brown/15 bg-white p-6 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-beige text-brown">
                <th className="py-2 pr-4">Product</th>
                <th className="py-2 pr-4">Customer</th>
                <th className="py-2 pr-4">Rating</th>
                <th className="py-2 pr-4">Comment</th>
                <th className="py-2 pr-4">Date</th>
                <th className="py-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-beige/60">
              {reviews.map((r) => (
                <tr key={r.id}>
                  <td className="py-3 pr-4 font-semibold text-ink">
                    {r.product_name}
                  </td>
                  <td className="py-3 pr-4 text-ink/80">{r.reviewer_name}</td>
                  <td className="py-3 pr-4 font-semibold text-forest">
                    {r.rating} ★
                  </td>
                  <td className="py-3 pr-4 text-ink/80 max-w-md">
                    {r.comment || "—"}
                  </td>
                  <td className="py-3 pr-4 text-xs text-ink/70 whitespace-nowrap">
                    {new Date(r.created_at).toLocaleDateString("en-IN")}
                  </td>
                  <td className="py-3">
                    <button
                      type="button"
                      disabled={deletingId === r.id}
                      onClick={() => handleDelete(r.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
