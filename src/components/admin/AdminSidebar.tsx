"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Box,
  MessageSquare,
  ShieldCheck,
  ShoppingBag,
  Star,
  Users,
  ArrowLeft,
} from "lucide-react";
import { VbalaLogo } from "@/components/layout/VbalaLogo";

const ADMIN_NAV = [
  { href: "/admin", label: "Analytics", icon: BarChart3 },
  { href: "/admin/products", label: "Products", icon: Box },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/reviews", label: "Reviews", icon: Star },
  { href: "/admin/enquiries", label: "Enquiries", icon: MessageSquare },
  { href: "/admin/team", label: "Team & Roles", icon: ShieldCheck },
];

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-full lg:w-64 shrink-0 bg-forest text-cream border-b lg:border-b-0 lg:border-r border-brown/20 p-5 flex flex-col justify-between">
      <div className="space-y-6">
        <div className="flex items-center justify-between lg:block">
          <VbalaLogo inverted />
          <span className="inline-block lg:mt-2 rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-ink">
            Admin
          </span>
        </div>

        <nav aria-label="Admin navigation" className="flex lg:flex-col gap-1.5 overflow-x-auto">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium whitespace-nowrap vbala-transition ${
                  active
                    ? "bg-cream text-forest font-semibold"
                    : "text-beige/90 hover:bg-cream/10 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="hidden lg:block pt-6 border-t border-cream/15">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-medium text-beige/85 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Vbala Storefront
        </Link>
      </div>
    </aside>
  );
}
