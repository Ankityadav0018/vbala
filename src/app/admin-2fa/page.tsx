"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/Button";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

export default function Admin2FAPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(() => isSupabaseConfigured());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(() =>
    isSupabaseConfigured() ? null : "Supabase is not configured."
  );
  const [factorId, setFactorId] = useState<string | null>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [code, setCode] = useState("");

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      return;
    }

    const supabase = createClient();

    async function initMfa() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) {
          router.replace("/login?next=/admin");
          return;
        }

        const { data: aal } =
          await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (aal?.currentLevel === "aal2") {
          router.replace("/admin");
          return;
        }

        const { data: factors, error: listErr } =
          await supabase.auth.mfa.listFactors();
        if (listErr) {
          setError(listErr.message);
          setLoading(false);
          return;
        }

        const verifiedTotp = (factors?.totp ?? []).find(
          (f) => f.status === "verified"
        );

        if (verifiedTotp) {
          setFactorId(verifiedTotp.id);
          setLoading(false);
          return;
        }

        // Clean up any stale unverified TOTP factors before enrolling a fresh one
        for (const f of factors?.totp ?? []) {
          if ((f.status as string) !== "verified") {
            await supabase.auth.mfa.unenroll({ factorId: f.id });
          }
        }

        const { data: enrolled, error: enrollErr } =
          await supabase.auth.mfa.enroll({
            factorType: "totp",
            friendlyName: "Vbala Admin 2FA",
          });

        if (enrollErr || !enrolled) {
          setError(enrollErr?.message ?? "Failed to initialize 2FA enrollment.");
          setLoading(false);
          return;
        }

        setFactorId(enrolled.id);
        setQrCode(enrolled.totp.qr_code);
        setSecret(enrolled.totp.secret);
      } catch {
        setError("Failed to load 2FA settings.");
      } finally {
        setLoading(false);
      }
    }

    void initMfa();
  }, [router]);

  async function handleVerify(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!factorId) return;
    setError(null);
    setSubmitting(true);

    try {
      const supabase = createClient();
      const { error: verifyErr } =
        await supabase.auth.mfa.challengeAndVerify({
          factorId,
          code: code.trim(),
        });

      if (verifyErr) {
        setError(verifyErr.message);
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Verification failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-md px-4 py-14">
        <div className="rounded-3xl border border-brown/15 bg-white p-8 shadow-sm space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-forest/10 text-forest">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-heading text-2xl text-ink">
                Admin 2FA Required
              </h1>
              <p className="text-xs text-ink/70">
                Two-factor authentication is mandatory for all Vbala admins.
              </p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {error}
            </div>
          )}

          {loading ? (
            <p className="text-sm text-ink/70 py-4 text-center">
              Checking 2FA status...
            </p>
          ) : (
            <form onSubmit={handleVerify} className="space-y-4">
              {qrCode && (
                <div className="rounded-2xl border border-beige bg-cream/40 p-4 text-center space-y-3">
                  <p className="text-xs font-medium text-ink/80">
                    Scan this QR code with Google Authenticator, 1Password, or
                    Authy:
                  </p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qrCode}
                    alt="2FA QR Code"
                    className="mx-auto h-44 w-44 rounded-xl bg-white p-2 border border-brown/10"
                  />
                  {secret && (
                    <p className="text-[11px] text-ink/70 break-all">
                      Manual key: <code className="font-mono">{secret}</code>
                    </p>
                  )}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-ink mb-1">
                  6-Digit Authenticator Code
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="123456"
                  className="w-full min-h-[44px] rounded-xl border border-brown/25 bg-cream/40 px-4 py-2.5 text-center font-mono text-lg tracking-widest text-ink focus:border-forest focus:outline-none"
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={submitting || !factorId}
                className="w-full"
              >
                {submitting ? "Verifying..." : "Verify & Enter Admin"}
              </Button>
            </form>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
