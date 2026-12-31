import { redirect } from "next/navigation";
import { createClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import type { Profile, UserRole } from "@/types/domain";

export function isAdminRole(role: UserRole | string | undefined | null): boolean {
  return role === "admin" || role === "super_admin";
}

export async function getCurrentUserProfile(): Promise<{
  userId: string;
  email: string | undefined;
  profile: Profile | null;
  aal: string | null;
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

  let aal: string | null = null;
  if (supabase.auth.mfa?.getAuthenticatorAssuranceLevel) {
    const { data: aalData } =
      await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    aal = aalData?.currentLevel ?? null;
  }

  return {
    userId: user.id,
    email: user.email,
    profile: profile ?? null,
    aal,
  };
}

/**
 * Server-side admin guard for pages and layouts.
 * Always verifies role ('admin' | 'super_admin'), not blocked, and 2FA (aal2).
 */
export async function requireAdminPage(): Promise<{
  userId: string;
  email: string | undefined;
  profile: Profile;
}> {
  const session = await getCurrentUserProfile();

  if (!session) {
    redirect("/login?next=/admin");
  }

  if (
    !session.profile ||
    !isAdminRole(session.profile.role) ||
    session.profile.is_blocked
  ) {
    redirect("/");
  }

  if (session.aal !== "aal2") {
    redirect("/admin-2fa");
  }

  return {
    userId: session.userId,
    email: session.email,
    profile: session.profile,
  };
}

/**
 * Server-side admin guard for API Route Handlers.
 */
export async function verifyAdminApi(options?: {
  requireSuperAdmin?: boolean;
}): Promise<{
  ok: boolean;
  userId?: string;
  email?: string;
  role?: UserRole;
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

  if (
    !session.profile ||
    !isAdminRole(session.profile.role) ||
    session.profile.is_blocked
  ) {
    return { ok: false, status: 403, error: "Forbidden: admin role required" };
  }

  if (session.aal !== "aal2") {
    return {
      ok: false,
      status: 403,
      error: "2FA verification required for admin access",
    };
  }

  if (options?.requireSuperAdmin && session.profile.role !== "super_admin") {
    return {
      ok: false,
      status: 403,
      error: "Forbidden: super_admin role required",
    };
  }

  return {
    ok: true,
    userId: session.userId,
    email: session.email,
    role: session.profile.role,
    status: 200,
  };
}
