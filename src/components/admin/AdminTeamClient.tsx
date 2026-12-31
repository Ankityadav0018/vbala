"use client";

import { useState, type FormEvent } from "react";
import { Copy, ShieldCheck, Trash2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import type { AdminAuditLog, AdminInvite, UserRole } from "@/types/domain";

export interface TeamMember {
  id: string;
  full_name: string | null;
  phone: string | null;
  email: string | null;
  role: UserRole;
  invited_by: string | null;
  is_blocked?: boolean;
  created_at: string;
}

interface AdminTeamClientProps {
  currentUserId: string;
  currentUserRole: UserRole;
  initialTeam: TeamMember[];
  initialInvites: AdminInvite[];
  initialAuditLogs: AdminAuditLog[];
}

export function AdminTeamClient({
  currentUserId,
  currentUserRole,
  initialTeam,
  initialInvites,
  initialAuditLogs,
}: AdminTeamClientProps) {
  const [team, setTeam] = useState<TeamMember[]>(initialTeam);
  const [invites, setInvites] = useState<AdminInvite[]>(initialInvites);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>(initialAuditLogs);

  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"admin" | "super_admin">("admin");
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [nowMs] = useState(() => Date.now());

  const isSuperAdmin = currentUserRole === "super_admin";
  const superAdminCount = team.filter((m) => m.role === "super_admin").length;

  async function refreshTeam() {
    const res = await fetch("/api/admin/team");
    if (!res.ok) return;
    const data = (await res.json()) as {
      team?: TeamMember[];
      invites?: AdminInvite[];
      auditLogs?: AdminAuditLog[];
    };
    if (data.team) setTeam(data.team);
    if (data.invites) setInvites(data.invites);
    if (data.auditLogs) setAuditLogs(data.auditLogs);
  }

  async function handleInvite(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    setInviteUrl(null);
    setLoading(true);

    try {
      const res = await fetch("/api/admin/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, role }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        inviteUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error || "Failed to send invite.");
        return;
      }
      setEmail("");
      setInviteUrl(data.inviteUrl ?? null);
      setStatusMsg("Invite created (expires in 24 hours).");
      await refreshTeam();
    } catch {
      setError("Network error while creating invite.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRoleChange(
    targetUserId: string,
    newRole: "admin" | "super_admin"
  ) {
    setError(null);
    setStatusMsg(null);
    const res = await fetch("/api/admin/team", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetUserId, role: newRole }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      setError(data.error || "Failed to update role.");
      return;
    }
    setStatusMsg("Role updated.");
    await refreshTeam();
  }

  async function handleRevokeUser(userId: string) {
    setError(null);
    setStatusMsg(null);
    const res = await fetch(`/api/admin/team?userId=${userId}`, {
      method: "DELETE",
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      setError(data.error || "Failed to revoke access.");
      return;
    }
    setStatusMsg("Admin access revoked immediately.");
    await refreshTeam();
  }

  async function handleRevokeInvite(inviteId: string) {
    setError(null);
    setStatusMsg(null);
    const res = await fetch(`/api/admin/team?inviteId=${inviteId}`, {
      method: "DELETE",
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      setError(data.error || "Failed to revoke invite.");
      return;
    }
    setStatusMsg("Invite revoked.");
    await refreshTeam();
  }

  return (
    <div className="space-y-8">
      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {error}
        </div>
      )}
      {statusMsg && (
        <div
          role="status"
          className="rounded-2xl border border-forest/25 bg-forest/10 px-4 py-3 text-sm text-forest"
        >
          {statusMsg}
        </div>
      )}

      {/* Invite Admin */}
      <section className="rounded-3xl border border-brown/15 bg-white p-6 space-y-4">
        <div className="flex items-center gap-2">
          <UserPlus className="h-5 w-5 text-forest" />
          <h2 className="font-heading text-xl text-ink">
            Invite Team Member
          </h2>
        </div>
        <form
          onSubmit={handleInvite}
          className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
        >
          <div className="sm:col-span-6">
            <label className="block text-xs font-medium text-ink/75 mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="teammate@vbala.in"
              className="w-full min-h-[44px] rounded-xl border border-brown/25 bg-cream/40 px-4 py-2 text-sm text-ink focus:border-forest focus:outline-none"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-ink/75 mb-1">
              Role
            </label>
            <select
              value={role}
              onChange={(e) =>
                setRole(e.target.value as "admin" | "super_admin")
              }
              className="w-full min-h-[44px] rounded-xl border border-brown/25 bg-cream/40 px-3 py-2 text-sm text-ink focus:border-forest focus:outline-none"
            >
              <option value="admin">Admin</option>
              {isSuperAdmin && (
                <option value="super_admin">Super Admin</option>
              )}
            </select>
          </div>
          <div className="sm:col-span-3">
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={loading}
              className="w-full min-h-[44px]"
            >
              {loading ? "Sending..." : "Send 24h Invite"}
            </Button>
          </div>
        </form>

        {inviteUrl && (
          <div className="rounded-2xl border border-forest/20 bg-beige/40 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="font-mono break-all text-ink">{inviteUrl}</span>
            <button
              type="button"
              onClick={() => void navigator.clipboard.writeText(inviteUrl)}
              className="inline-flex items-center gap-1.5 rounded-full bg-forest px-3 py-1.5 font-semibold text-cream hover:bg-forest/90 cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy Link
            </button>
          </div>
        )}
      </section>

      {/* Active Admin Team */}
      <section className="rounded-3xl border border-brown/15 bg-white p-6 space-y-4 overflow-x-auto">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-forest" />
          <h2 className="font-heading text-xl text-ink">Active Admin Team</h2>
        </div>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-beige text-brown">
              <th className="py-2 pr-4">Name</th>
              <th className="py-2 pr-4">Email</th>
              <th className="py-2 pr-4">Role</th>
              <th className="py-2 pr-4">Joined</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-beige/60">
            {team.map((member) => {
              const isSelf = member.id === currentUserId;
              const isLastSuperAdmin =
                member.role === "super_admin" && superAdminCount <= 1;
              const canRevoke =
                !isSelf &&
                !isLastSuperAdmin &&
                (isSuperAdmin ||
                  (member.role === "admin" &&
                    member.invited_by === currentUserId));

              return (
                <tr key={member.id}>
                  <td className="py-3 pr-4 font-semibold text-ink">
                    {member.full_name || "—"} {isSelf && "(You)"}
                  </td>
                  <td className="py-3 pr-4 text-ink/80">
                    {member.email || "—"}
                  </td>
                  <td className="py-3 pr-4">
                    <Badge
                      variant={
                        member.role === "super_admin" ? "forest" : "accent"
                      }
                    >
                      {member.role}
                    </Badge>
                  </td>
                  <td className="py-3 pr-4 text-ink/70">
                    {new Date(member.created_at).toLocaleDateString("en-IN")}
                  </td>
                  <td className="py-3 flex flex-wrap items-center gap-2">
                    {isSuperAdmin && !isSelf && !isLastSuperAdmin && (
                      <button
                        type="button"
                        onClick={() =>
                          handleRoleChange(
                            member.id,
                            member.role === "super_admin"
                              ? "admin"
                              : "super_admin"
                          )
                        }
                        className="rounded-lg border border-brown/25 px-2.5 py-1 text-xs font-medium text-ink hover:bg-beige/50 cursor-pointer"
                      >
                        {member.role === "super_admin"
                          ? "Make Admin"
                          : "Make Super Admin"}
                      </button>
                    )}
                    {canRevoke && (
                      <button
                        type="button"
                        onClick={() => handleRevokeUser(member.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Revoke
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {/* Pending / Recent Invites */}
      <section className="rounded-3xl border border-brown/15 bg-white p-6 space-y-4 overflow-x-auto">
        <h2 className="font-heading text-xl text-ink">Invitations</h2>
        {invites.length === 0 ? (
          <p className="text-sm text-ink/70">No invitations sent yet.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-beige text-brown">
                <th className="py-2 pr-4">Email</th>
                <th className="py-2 pr-4">Role</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 pr-4">Expires</th>
                <th className="py-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-beige/60">
              {invites.map((inv) => {
                const expired =
                  new Date(inv.expires_at).getTime() <= nowMs;
                const status = inv.revoked_at
                  ? "Revoked"
                  : inv.accepted_at
                    ? "Accepted"
                    : expired
                      ? "Expired"
                      : "Pending";
                const canRevokeInvite =
                  status === "Pending" &&
                  (isSuperAdmin || inv.invited_by === currentUserId);

                return (
                  <tr key={inv.id}>
                    <td className="py-3 pr-4 font-medium">{inv.email}</td>
                    <td className="py-3 pr-4 uppercase text-xs font-semibold">
                      {inv.role}
                    </td>
                    <td className="py-3 pr-4 text-xs">{status}</td>
                    <td className="py-3 pr-4 text-xs text-ink/70">
                      {new Date(inv.expires_at).toLocaleString("en-IN")}
                    </td>
                    <td className="py-3">
                      {canRevokeInvite && (
                        <button
                          type="button"
                          onClick={() => handleRevokeInvite(inv.id)}
                          className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          Revoke
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>

      {/* Immutable Audit Log */}
      <section className="rounded-3xl border border-brown/15 bg-white p-6 space-y-4 overflow-x-auto">
        <div>
          <h2 className="font-heading text-xl text-ink">
            Immutable Security Audit Log
          </h2>
          <p className="text-xs text-ink/70 mt-0.5">
            Records role changes, edits, deletes, refunds, and exports. Cannot
            be edited or deleted.
          </p>
        </div>
        {auditLogs.length === 0 ? (
          <p className="text-sm text-ink/70">No audit events recorded yet.</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-beige text-brown">
                <th className="py-2 pr-4">Time</th>
                <th className="py-2 pr-4">Actor</th>
                <th className="py-2 pr-4">Action</th>
                <th className="py-2 pr-4">Target</th>
                <th className="py-2">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-beige/60">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 pr-4 whitespace-nowrap text-ink/70">
                    {new Date(log.created_at).toLocaleString("en-IN")}
                  </td>
                  <td className="py-2.5 pr-4">
                    {log.actor_email || log.actor_id || "system"}{" "}
                    {log.actor_role && `(${log.actor_role})`}
                  </td>
                  <td className="py-2.5 pr-4 font-mono font-semibold text-forest">
                    {log.action}
                  </td>
                  <td className="py-2.5 pr-4">
                    {log.target_type} {log.target_id ? `#${log.target_id.slice(0, 8)}` : ""}
                  </td>
                  <td className="py-2.5 font-mono text-[11px] text-ink/75">
                    {JSON.stringify(log.details)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
