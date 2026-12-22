import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";
import { WishlistClient } from "@/components/cart/WishlistClient";
import { getProducts } from "@/lib/catalog/queries";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Wishlist",
  description: "Your saved Vbala handcrafted cow dung products.",
};

export default async function WishlistPage() {
  const products = await getProducts();

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-[1200px] px-4 py-10 sm:px-6">
        <div className="pb-6 border-b border-brown/15 mb-8">
          <h1 className="font-heading text-3xl sm:text-4xl text-ink">
            Your Vbala Wishlist
          </h1>
          <p className="text-sm text-ink/75 mt-1">
            Items you saved for later.
          </p>
        </div>
        <WishlistClient products={products} />
      </main>
      <Footer />
      <WhatsAppButton />
    </div>
  );
}
