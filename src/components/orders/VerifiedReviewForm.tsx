"use client";

import { useState, type FormEvent } from "react";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface VerifiedReviewFormProps {
  productId: string;
  productName: string;
  orderId: string;
}

export function VerifiedReviewForm({
  productId,
  productName,
  orderId,
}: VerifiedReviewFormProps) {
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [status, setStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus(null);
    setLoading(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          orderId,
          rating,
          title,
          body,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setStatus({
          type: "error",
          text: data.error || "Could not submit review.",
        });
      } else {
        setStatus({
          type: "success",
          text: "Thank you! Your verified review is now live.",
        });
        setTitle("");
        setBody("");
      }
    } catch {
      setStatus({ type: "error", text: "Network error." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-brown/15 bg-cream/40 p-4 space-y-3"
    >
      <p className="text-sm font-semibold text-ink">
        Review {productName} (Verified Purchase)
      </p>

      {status && (
        <p
          role="status"
          className={`text-xs font-medium ${
            status.type === "error" ? "text-red-700" : "text-forest"
          }`}
        >
          {status.text}
        </p>
      )}

      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => setRating(star)}
            aria-label={`Rate ${star} stars`}
            className="p-0.5 cursor-pointer"
          >
            <Star
              className={`h-5 w-5 ${
                star <= rating ? "text-accent fill-current" : "text-brown/30"
              }`}
            />
          </button>
        ))}
      </div>

      <input
        type="text"
        required
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Short review headline"
        className="w-full rounded-xl border border-brown/25 bg-white px-3 py-2 text-sm text-ink focus:border-forest focus:outline-none"
      />

      <textarea
        rows={2}
        required
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Share your experience with this Vbala item..."
        className="w-full rounded-xl border border-brown/25 bg-white px-3 py-2 text-sm text-ink focus:border-forest focus:outline-none"
      />

      <Button type="submit" size="sm" variant="primary" disabled={loading}>
        {loading ? "Submitting..." : "Publish Verified Review"}
      </Button>
    </form>
  );
}
