"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/components/ui/Button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[Vbala UI Error]", error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-cream px-4 py-16 text-center">
      <div className="max-w-md space-y-5 rounded-3xl border border-brown/15 bg-white p-8 sm:p-10 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brown">
          500 • Something Went Wrong
        </p>
        <h1 className="font-heading text-3xl text-forest">
          We hit an unexpected snag
        </h1>
        <p className="text-sm text-ink/75">
          Please try refreshing this page. If the issue continues, contact Vbala
          support.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Button variant="primary" onClick={reset}>
            Try Again
          </Button>
          <Link href="/">
            <Button variant="outline">Go Home</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
