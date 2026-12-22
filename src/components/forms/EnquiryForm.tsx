"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";

interface EnquiryFormProps {
  type: "contact" | "bulk";
}

export function EnquiryForm({ type }: EnquiryFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [quantityEstimate, setQuantityEstimate] = useState("");
  const [message, setMessage] = useState("");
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
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          name,
          email,
          phone,
          company: company || undefined,
          quantityEstimate: quantityEstimate || undefined,
          message,
        }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setStatus({
          type: "error",
          text: data.error || "Please check your details and try again.",
        });
      } else {
        setStatus({
          type: "success",
          text: data.message || "Enquiry submitted!",
        });
        setName("");
        setEmail("");
        setPhone("");
        setCompany("");
        setQuantityEstimate("");
        setMessage("");
      }
    } catch {
      setStatus({ type: "error", text: "Network error. Please try again." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {status && (
        <div
          role="status"
          className={`rounded-xl px-4 py-3 text-sm ${
            status.type === "error"
              ? "border border-red-300 bg-red-50 text-red-800"
              : "border border-forest/30 bg-beige/60 text-forest font-medium"
          }`}
        >
          {status.text}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-ink mb-1">
            Full Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className="w-full rounded-xl border border-brown/25 bg-cream/40 px-4 py-2.5 text-ink focus:border-forest focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-ink mb-1">
            Mobile Number (India) *
          </label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="9876543210"
            className="w-full rounded-xl border border-brown/25 bg-cream/40 px-4 py-2.5 text-ink focus:border-forest focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-ink mb-1">
          Email Address *
        </label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="w-full rounded-xl border border-brown/25 bg-cream/40 px-4 py-2.5 text-ink focus:border-forest focus:outline-none"
        />
      </div>

      {type === "bulk" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-ink mb-1">
              Temple / Organization / Store Name
            </label>
            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Optional"
              className="w-full rounded-xl border border-brown/25 bg-cream/40 px-4 py-2.5 text-ink focus:border-forest focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">
              Estimated Quantity
            </label>
            <input
              type="text"
              value={quantityEstimate}
              onChange={(e) => setQuantityEstimate(e.target.value)}
              placeholder="e.g. 500 diyas / 100 kg manure"
              className="w-full rounded-xl border border-brown/25 bg-cream/40 px-4 py-2.5 text-ink focus:border-forest focus:outline-none"
            />
          </div>
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-ink mb-1">
          Message *
        </label>
        <textarea
          rows={4}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={
            type === "bulk"
              ? "Tell us which Vbala products, quantities, and delivery city you need..."
              : "How can Vbala help you?"
          }
          className="w-full rounded-xl border border-brown/25 bg-cream/40 px-4 py-2.5 text-ink focus:border-forest focus:outline-none"
        />
      </div>

      <Button type="submit" variant="primary" size="lg" disabled={loading}>
        {loading
          ? "Sending..."
          : type === "bulk"
            ? "Submit Bulk Enquiry"
            : "Send Message"}
      </Button>
    </form>
  );
}
