import Link from "next/link";
import { VbalaLogo } from "@/components/layout/VbalaLogo";

const CATEGORIES = [
  { name: "Diyas", slug: "diyas" },
  { name: "Havan Cups", slug: "havan-cups" },
  { name: "Dhoop & Incense", slug: "dhoop-incense" },
  { name: "Planters & Pots", slug: "planters-pots" },
  { name: "Manure & Fertilizers", slug: "manure-fertilizers" },
  { name: "Decor & Handmade", slug: "decor-handmade" },
];

const POLICIES = [
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Service" },
  { href: "/refund", label: "Refund Policy" },
  { href: "/shipping", label: "Shipping Policy" },
];

export function Footer() {
  const whatsappNumber =
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919999999999";

  return (
    <footer className="bg-forest text-cream border-t border-brown/20 pb-20 lg:pb-0">
      <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
            <VbalaLogo inverted />
            <p className="text-sm text-beige/90 leading-relaxed max-w-xs">
              Vbala partners with rural artisans across India to craft
              sun-dried cow dung diyas, havan cups, dhoop, planters, and garden
              manure.
            </p>
          </div>

          {/* Shop Categories */}
          <div>
            <h2 className="font-heading text-lg text-accent mb-3">
              Categories
            </h2>
            <ul className="space-y-2 text-sm text-beige/90">
              {CATEGORIES.map((cat) => (
                <li key={cat.slug}>
                  <Link
                    href={`/shop?category=${cat.slug}`}
                    className="hover:text-white vbala-transition"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <h2 className="font-heading text-lg text-accent mb-3">Vbala</h2>
            <ul className="space-y-2 text-sm text-beige/90">
              <li>
                <Link href="/about" className="hover:text-white vbala-transition">
                  Our Story
                </Link>
              </li>
              <li>
                <Link
                  href="/bulk-enquiry"
                  className="hover:text-white vbala-transition"
                >
                  Bulk &amp; Temple Enquiry
                </Link>
              </li>
              <li>
                <Link
                  href="/orders"
                  className="hover:text-white vbala-transition"
                >
                  Track My Orders
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="hover:text-white vbala-transition"
                >
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Policies & Contact */}
          <div>
            <h2 className="font-heading text-lg text-accent mb-3">
              Policies &amp; Support
            </h2>
            <ul className="space-y-2 text-sm text-beige/90">
              {POLICIES.map((p) => (
                <li key={p.href}>
                  <Link
                    href={p.href}
                    className="hover:text-white vbala-transition"
                  >
                    {p.label}
                  </Link>
                </li>
              ))}
              <li className="pt-2">
                <a
                  href={`https://wa.me/${whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-accent font-semibold hover:underline"
                >
                  WhatsApp Support
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-cream/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-beige/80">
          <p>© 2026 Vbala. All rights reserved.</p>
          <p>Handcrafted Cow Dung Products • India</p>
        </div>
      </div>
    </footer>
  );
}
