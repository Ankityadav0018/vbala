import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";

export const metadata: Metadata = {
  title: "Shipping Policy",
  description: "Vbala dispatch timelines and pan-India delivery details.",
};

export default function ShippingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 space-y-6">
        <h1 className="font-heading text-4xl text-ink">Shipping Policy</h1>
        <div className="rounded-3xl border border-brown/15 bg-white p-7 space-y-4 text-sm sm:text-base text-ink/85 leading-relaxed">
          <p>
            Vbala dispatches orders within 2–3 business days from our partner
            craft hubs across India.
          </p>
          <p>
            Standard delivery takes 4–7 business days depending on your
            pincode. Tracking details are updated in your My Orders dashboard
            once shipped.
          </p>
        </div>
      </main>
      <Footer />
      <WhatsAppButton />
    </div>
  );
}
