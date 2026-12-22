import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";
import { Badge } from "@/components/ui/Badge";
import { EnquiryForm } from "@/components/forms/EnquiryForm";

export const metadata: Metadata = {
  title: "Bulk & Temple Enquiry",
  description:
    "Request wholesale or bulk pricing from Vbala for temples, festivals, nurseries, and events.",
};

export default function BulkEnquiryPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
        <div className="space-y-2">
          <Badge variant="accent">Wholesale &amp; Festivals</Badge>
          <h1 className="font-heading text-4xl text-ink">
            Bulk &amp; Temple Orders
          </h1>
          <p className="text-ink/75">
            Planning a festival event, temple havan supply, or nursery order?
            Share your requirements and our Vbala team will send a custom quote.
          </p>
        </div>

        <div className="rounded-3xl border border-brown/15 bg-white p-7 sm:p-10">
          <EnquiryForm type="bulk" />
        </div>
      </main>
      <Footer />
      <WhatsAppButton />
    </div>
  );
}
