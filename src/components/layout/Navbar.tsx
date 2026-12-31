"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Heart, Package, ShieldCheck, ShoppingBag, User } from "lucide-react";
import { VbalaLogo } from "@/components/layout/VbalaLogo";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { getLocalCart, subscribeCart } from "@/lib/store/local-cart";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

const NAV_LINKS = [
  { href: "/shop", label: "Shop" },
  { href: "/about", label: "Our Story" },
  { href: "/bulk-enquiry", label: "Bulk Enquiry" },
  { href: "/contact", label: "Contact" },
];

const EMPTY_CART: ReturnType<typeof getLocalCart> = [];

export function Navbar() {
  const cart = useSyncExternalStore(
    subscribeCart,
    getLocalCart,
    () => EMPTY_CART
  );
  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    let active = true;

    async function syncAuthState(userId: string | undefined) {
      if (!active) return;
      setIsSignedIn(Boolean(userId));
      if (!userId) {
        setIsAdmin(false);
        return;
      }
      const { data: profile } = await supabase
        .from("profiles")
        .select("role, is_blocked")
        .eq("id", userId)
        .single();
      if (!active) return;
      setIsAdmin(
        Boolean(
          profile &&
            (profile.role === "admin" || profile.role === "super_admin") &&
            !profile.is_blocked
        )
      );
    }

    supabase.auth.getUser().then(({ data }) => {
      void syncAuthState(data.user?.id);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      void syncAuthState(session?.user?.id);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-brown/15 bg-cream/95 backdrop-blur-sm">
        <div className="bg-forest text-cream text-xs sm:text-sm py-1.5 px-3 text-center">
          Handcrafted in India • COD &amp; Razorpay available
        </div>

        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <VbalaLogo />

          {/* Laptop (1024px+) top navigation */}
          <nav
            aria-label="Primary"
            className="hidden lg:flex items-center gap-7"
          >
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-base font-medium text-ink hover:text-forest vbala-transition"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Laptop action icons (mobile uses sticky bottom nav) */}
          <div className="flex items-center gap-2">
            <Link
              href="/wishlist"
              aria-label="Wishlist"
              className="hidden lg:flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-beige/60 vbala-transition"
            >
              <Heart className="h-5 w-5" />
            </Link>
            <Link
              href="/cart"
              aria-label="Shopping Cart"
              className="hidden lg:flex relative h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-beige/60 vbala-transition"
            >
              <ShoppingBag className="h-5 w-5" />
              {cartCount > 0 && (
                <span className="absolute top-0.5 right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-bold text-ink">
                  {cartCount}
                </span>
              )}
            </Link>
            <Link
              href="/orders"
              aria-label="My Orders"
              className="hidden lg:inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium text-ink hover:bg-beige/60 vbala-transition"
            >
              <Package className="h-4 w-4 text-forest" />
              <span>My Orders</span>
            </Link>
            {isAdmin && (
              <Link
                href="/admin"
                aria-label="Admin Panel"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-forest px-4 py-2 text-sm font-semibold text-cream hover:bg-forest/90 vbala-transition"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Admin</span>
              </Link>
            )}
            {isSignedIn ? (
              <form action="/auth/signout" method="post">
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-forest/30 bg-white px-4 py-2 text-sm font-semibold text-forest hover:bg-beige/40 vbala-transition cursor-pointer"
                >
                  <User className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              </form>
            ) : (
              <Link
                href="/login"
                aria-label="Account Sign In"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-forest/30 bg-white px-4 py-2 text-sm font-semibold text-forest hover:bg-beige/40 vbala-transition"
              >
                <User className="h-4 w-4" />
                <span>Sign In</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      <MobileBottomNav />
    </>
  );
}
