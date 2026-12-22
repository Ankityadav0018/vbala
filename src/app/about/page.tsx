import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Our Story",
  description:
    "Learn how Vbala works with rural Indian artisans and gaushalas to craft cow dung diyas, havan cups, dhoop, planters, and manure.",
};

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
        <div className="space-y-3">
          <Badge variant="forest">About Vbala</Badge>
          <h1 className="font-heading text-4xl sm:text-5xl text-ink">
            Crafted by Village Hands, Delivered Across India
          </h1>
        </div>

        <div className="rounded-3xl border border-brown/15 bg-white p-7 sm:p-10 space-y-5 text-base text-ink/85 leading-relaxed">
          <p>
            <strong>Vbala</strong> is an Indian craft brand dedicated to
            making traditional cow dung products accessible to modern homes,
            temples, and urban gardens.
          </p>
          <p>
            We partner directly with rural gaushalas and women-led artisan
            groups who hand-mold and sun-dry diyas, havan cups, dhoop cones,
            planters, and composted garden manure. Every batch is inspected for
            finish and packed carefully for pan-India shipping.
          </p>
          <p>
            We believe in transparent communication: no unverified claims, no
            fake reviews, and honest pricing—with Cash on Delivery and Razorpay
            support across India.
          </p>
          <div className="pt-4 flex flex-wrap gap-3">
            <Link href="/shop">
              <Button variant="primary">Explore Vbala Shop</Button>
            </Link>
            <Link href="/bulk-enquiry">
              <Button variant="outline">Bulk &amp; Temple Orders</Button>
            </Link>
          </div>
        </div>
      </main>
      <Footer />
      <WhatsAppButton />
    </div>
  );
}
