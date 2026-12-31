"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/Button";

function AcceptInviteContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAccept() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/team/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
      };
      if (res.status === 401) {
        router.push(
          `/login?next=${encodeURIComponent(`/accept-invite?token=${token}`)}`
        );
        return;
      }
      if (!res.ok || !data.ok) {
        setError(data.error || "Could not accept invite.");
        return;
      }
      router.push("/admin-2fa");
    } catch {
      setError("Unexpected error accepting invite.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-3xl border border-brown/15 bg-white p-8 shadow-sm space-y-5 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-forest/10 text-forest">
        <ShieldCheck className="h-6 w-6" />
      </div>
      <h1 className="font-heading text-2xl text-ink">
        Accept Vbala Admin Invite
      </h1>
      <p className="text-sm text-ink/75">
        You will be asked to set up 2FA after accepting this invitation.
        Invitations expire after 24 hours.
      </p>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {!token ? (
        <div className="space-y-3">
          <p className="text-sm text-red-700">Missing invite token.</p>
          <Link href="/" className="text-sm font-semibold text-forest underline">
            Go Home
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          <Button
            type="button"
            variant="primary"
            size="lg"
            onClick={handleAccept}
            disabled={loading}
            className="w-full"
          >
            {loading ? "Accepting..." : "Accept Admin Invitation"}
          </Button>
          <p className="text-xs text-ink/60">
            Not signed in yet?{" "}
            <Link
              href={`/login?next=${encodeURIComponent(
                `/accept-invite?token=${token}`
              )}`}
              className="font-semibold text-forest underline"
            >
              Sign in first
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}

export default function AcceptInvitePage() {
  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-md px-4 py-14">
        <Suspense
          fallback={
            <div className="py-12 text-center text-ink/70">
              Loading invitation...
            </div>
          }
        >
          <AcceptInviteContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
