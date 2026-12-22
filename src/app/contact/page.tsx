import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";
import { Badge } from "@/components/ui/Badge";
import { EnquiryForm } from "@/components/forms/EnquiryForm";

export const metadata: Metadata = {
  title: "Contact Vbala",
  description: "Get in touch with Vbala for order support or product questions.",
};

export default function ContactPage() {
  const whatsappNumber =
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919999999999";

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
        <div className="space-y-2">
          <Badge variant="beige">Support</Badge>
          <h1 className="font-heading text-4xl text-ink">Contact Vbala</h1>
          <p className="text-ink/75">
            Have a question about an order or product? Write to us or message
            us directly on{" "}
            <a
              href={`https://wa.me/${whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-forest underline"
            >
              WhatsApp
            </a>
            .
          </p>
        </div>

        <div className="rounded-3xl border border-brown/15 bg-white p-7 sm:p-10">
          <EnquiryForm type="contact" />
        </div>
      </main>
      <Footer />
      <WhatsAppButton />
    </div>
  );
}
