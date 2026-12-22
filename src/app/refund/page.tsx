import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";

export const metadata: Metadata = {
  title: "Refund & Cancellation Policy",
  description: "Vbala refund, replacement, and cancellation terms.",
};

export default function RefundPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 space-y-6">
        <h1 className="font-heading text-4xl text-ink">
          Refund &amp; Cancellation Policy
        </h1>
        <div className="rounded-3xl border border-brown/15 bg-white p-7 space-y-4 text-sm sm:text-base text-ink/85 leading-relaxed">
          <p>
            Orders can be cancelled before dispatch by contacting Vbala support.
          </p>
          <p>
            If your package arrives damaged in transit, please share photos
            within 48 hours of delivery via WhatsApp or our Contact page for a
            replacement or refund.
          </p>
        </div>
      </main>
      <Footer />
      <WhatsAppButton />
    </div>
  );
}
