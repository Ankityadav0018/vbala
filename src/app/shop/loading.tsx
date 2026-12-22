import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

export default function ShopLoading() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-10 w-64 rounded-xl bg-beige/60 mb-8" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-96 rounded-t-[999px] rounded-b-2xl border border-brown/10 bg-white/70 p-4"
            >
              <div className="h-64 w-full arch-card-media bg-beige/50" />
              <div className="mt-4 h-5 w-3/4 rounded bg-beige/60" />
              <div className="mt-2 h-4 w-1/2 rounded bg-beige/40" />
            </div>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
