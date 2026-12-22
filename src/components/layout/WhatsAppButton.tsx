"use client";

import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";

export function WhatsAppButton() {
  const pathname = usePathname();
  const number = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919999999999";
  const href = `https://wa.me/${number}?text=${encodeURIComponent(
    "Namaste Vbala! I have a question about your products."
  )}`;

  // On product pages on mobile, sit well above both the bottom nav (64px) and sticky buy bar (~68px)
  const isProductPage = pathname.startsWith("/product/");
  const mobileBottomClass = isProductPage
    ? "bottom-[148px] lg:bottom-6"
    : "bottom-20 lg:bottom-6";

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Vbala on WhatsApp"
      className={`fixed right-4 z-30 inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-full bg-forest px-3.5 py-2.5 text-sm font-semibold text-white shadow-lg border border-accent/50 hover:bg-forest/95 vbala-transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent lg:right-6 lg:px-4 ${mobileBottomClass}`}
    >
      <MessageCircle className="h-5 w-5 text-accent" />
      <span className="hidden lg:inline">WhatsApp Us</span>
    </a>
  );
}
