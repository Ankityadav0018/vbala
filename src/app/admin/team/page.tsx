import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/auth/require-admin";
import {
  createAdminClient,
  isAdminClientConfigured,
} from "@/lib/supabase/admin";
import {
  AdminTeamClient,
  type TeamMember,
} from "@/components/admin/AdminTeamClient";
import type { AdminAuditLog, AdminInvite } from "@/types/domain";

export const metadata: Metadata = {
  title: "Admin Team & Roles",
};

export default async function AdminTeamPage() {
  const { userId, profile } = await requireAdminPage();

  if (!isAdminClientConfigured()) {
    return (
      <div className="rounded-3xl border border-brown/15 bg-white p-8 text-sm text-ink/75">
        Configure Supabase keys in <code>.env.local</code> to manage team roles.
      </div>
    );
  }

  const admin = createAdminClient();
  const [
    { data: profiles },
    { data: invites },
    { data: auditLogs },
    { data: authUsersData },
  ] = await Promise.all([
    admin
      .from("profiles")
      .select("id, full_name, phone, role, invited_by, is_blocked, created_at")
      .in("role", ["admin", "super_admin"])
      .order("created_at", { ascending: true }),
    admin
      .from("admin_invites")
      .select(
        "id, email, role, invited_by, expires_at, accepted_at, revoked_at, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(50),
    admin
      .from("admin_audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
    admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
  ]);

  const emailById = new Map<string, string>();
  for (const u of authUsersData?.users ?? []) {
    if (u.email) emailById.set(u.id, u.email);
  }

  const team: TeamMember[] = (profiles ?? []).map((p) => ({
    id: p.id as string,
    full_name: p.full_name as string | null,
    phone: p.phone as string | null,
    email: emailById.get(p.id as string) ?? null,
    role: p.role as TeamMember["role"],
    invited_by: p.invited_by as string | null,
    is_blocked: Boolean(p.is_blocked),
    created_at: p.created_at as string,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl text-ink">
          Team, Roles &amp; Audit Log
        </h1>
        <p className="text-sm text-ink/75 mt-1">
          Invite admins with 24-hour links, manage permissions, and review the
          immutable security audit log.
        </p>
      </div>

      <AdminTeamClient
        currentUserId={userId}
        currentUserRole={profile.role}
        initialTeam={team}
        initialInvites={(invites ?? []) as AdminInvite[]}
        initialAuditLogs={(auditLogs ?? []) as AdminAuditLog[]}
      />
    </div>
  );
}
