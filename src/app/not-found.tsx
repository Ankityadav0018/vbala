import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/Button";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-16 text-center">
        <div className="max-w-md space-y-5 rounded-3xl border border-brown/15 bg-white p-8 sm:p-10 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brown">
            404 • Page Not Found
          </p>
          <h1 className="font-heading text-4xl text-forest">
            This Vbala path wasn&apos;t found
          </h1>
          <p className="text-sm text-ink/75">
            The page or product you are looking for may have moved or is no
            longer available.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link href="/">
              <Button variant="primary">Return Home</Button>
            </Link>
            <Link href="/shop">
              <Button variant="outline">Browse Shop</Button>
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
