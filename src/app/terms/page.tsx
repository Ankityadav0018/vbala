import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms and conditions for using the Vbala storefront.",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 space-y-6">
        <h1 className="font-heading text-4xl text-ink">Terms of Service</h1>
        <div className="rounded-3xl border border-brown/15 bg-white p-7 space-y-4 text-sm sm:text-base text-ink/85 leading-relaxed">
          <p>
            By placing an order on Vbala, you confirm that your shipping address
            and contact details are accurate for delivery within India.
          </p>
          <p>
            All prices are listed in Indian Rupees (INR). Handmade cow dung
            products may show slight natural variations in texture and shade.
          </p>
        </div>
      </main>
      <Footer />
      <WhatsAppButton />
    </div>
  );
}
