import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Vbala collects, uses, and protects customer information.",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 space-y-6">
        <h1 className="font-heading text-4xl text-ink">Privacy Policy</h1>
        <div className="rounded-3xl border border-brown/15 bg-white p-7 space-y-4 text-sm sm:text-base text-ink/85 leading-relaxed">
          <p>
            Vbala respects your privacy. We collect only the details needed to
            process your orders, coordinate Indian shipping, and respond to
            support or bulk enquiries.
          </p>
          <p>
            Payment card/UPI details are processed securely by Razorpay; Vbala
            does not store your card or UPI PINs on our servers.
          </p>
          <p>
            For data access or deletion requests, please reach out via our
            Contact page.
          </p>
        </div>
      </main>
      <Footer />
      <WhatsAppButton />
    </div>
  );
}
