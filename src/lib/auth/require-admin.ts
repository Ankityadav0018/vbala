import { redirect } from "next/navigation";
import { createClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import type { Profile } from "@/types/domain";

export async function getCurrentUserProfile(): Promise<{
  userId: string;
  email: string | undefined;
  profile: Profile | null;
} | null> {
  if (!isSupabaseServerConfigured()) {
    return null;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single<Profile>();

  return {
    userId: user.id,
    email: user.email,
    profile: profile ?? null,
  };
}

/**
 * Server-side admin guard for pages and layouts.
 * Always verifies role = 'admin' from Postgres, never only in the UI.
 */
export async function requireAdminPage(): Promise<{
  userId: string;
  profile: Profile;
}> {
  const session = await getCurrentUserProfile();

  if (!session) {
    redirect("/login?next=/admin");
  }

  if (session.profile?.role !== "admin") {
    redirect("/");
  }

  return {
    userId: session.userId,
    profile: session.profile,
  };
}

/**
 * Server-side admin guard for API Route Handlers.
 */
export async function verifyAdminApi(): Promise<{
  ok: boolean;
  userId?: string;
  status: number;
  error?: string;
}> {
  if (!isSupabaseServerConfigured()) {
    return { ok: false, status: 503, error: "Supabase is not configured" };
  }

  const session = await getCurrentUserProfile();
  if (!session) {
    return { ok: false, status: 401, error: "Unauthorized" };
  }

  if (session.profile?.role !== "admin") {
    return { ok: false, status: 403, error: "Forbidden: admin role required" };
  }

  return { ok: true, userId: session.userId, status: 200 };
}
