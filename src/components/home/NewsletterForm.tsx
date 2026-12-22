"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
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
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setStatus({
          type: "error",
          text: data.error || "Unable to subscribe.",
        });
      } else {
        setStatus({
          type: "success",
          text: data.message || "Subscribed to Vbala updates!",
        });
        setEmail("");
      }
    } catch {
      setStatus({ type: "error", text: "Network error. Please try again." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto space-y-2">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col sm:flex-row gap-3"
      >
        <label htmlFor="newsletter-email" className="sr-only">
          Email address
        </label>
        <input
          id="newsletter-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email address"
          className="flex-1 rounded-full border border-brown/25 bg-white px-5 py-3 text-base text-ink focus:border-forest focus:outline-none"
        />
        <Button type="submit" variant="accent" size="lg" disabled={loading}>
          {loading ? "Joining..." : "Subscribe"}
        </Button>
      </form>
      {status && (
        <p
          role="status"
          className={`text-center text-sm ${
            status.type === "error" ? "text-red-700" : "text-forest font-medium"
          }`}
        >
          {status.text}
        </p>
      )}
    </div>
  );
}
