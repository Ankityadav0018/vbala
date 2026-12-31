import { NextResponse } from "next/server";
import { z } from "zod";
import nodemailer from "nodemailer";
import { verifyAdminApi } from "@/lib/auth/require-admin";
import { logAdminAction } from "@/lib/auth/audit";
import { generateInviteToken } from "@/lib/auth/invite-token";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSiteUrl } from "@/lib/utils/site-url";

const inviteSchema = z.object({
  email: z.string().trim().email("Valid email is required"),
  role: z.enum(["admin", "super_admin"]),
});

const roleChangeSchema = z.object({
  targetUserId: z.string().uuid("Valid user ID is required"),
  role: z.enum(["admin", "super_admin"]),
});

async function sendInviteEmail(to: string, role: string, inviteUrl: string) {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return;

  try {
    const transporter = nodemailer.createTransport({
      host,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: { user, pass },
    });
    const from = process.env.SMTP_FROM || "Vbala <orders@vbala.in>";
    await transporter.sendMail({
      from,
      to,
      subject: `Vbala Admin Invitation (${role === "super_admin" ? "Super Admin" : "Admin"})`,
      html: `<div style="font-family:sans-serif;max-width:560px;margin:0 auto">
        <h2>You are invited to Vbala Admin</h2>
        <p>You have been invited as <strong>${role}</strong>. This link expires in <strong>24 hours</strong>.</p>
        <p><a href="${inviteUrl}" style="display:inline-block;padding:12px 20px;background:#1F4D36;color:#fff;text-decoration:none;border-radius:8px">Accept Admin Invite</a></p>
        <p style="font-size:12px;color:#666">If the button does not work, copy this URL: ${inviteUrl}</p>
      </div>`,
    });
  } catch (err) {
    console.error("[Vbala Admin Invite Email Error]", err);
  }
}

export async function GET() {
  const auth = await verifyAdminApi();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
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
      .select("id, email, role, invited_by, expires_at, accepted_at, revoked_at, created_at")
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

  const team = (profiles ?? []).map((p) => ({
    ...p,
    email: emailById.get(p.id as string) ?? null,
  }));

  return NextResponse.json({
    ok: true,
    currentUserId: auth.userId,
    currentUserRole: auth.role,
    team,
    invites: invites ?? [],
    auditLogs: auditLogs ?? [],
  });
}

export async function POST(request: Request) {
  const auth = await verifyAdminApi();
  if (!auth.ok || !auth.userId) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = inviteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid invite input" },
      { status: 400 }
    );
  }

  if (parsed.data.role === "super_admin" && auth.role !== "super_admin") {
    return NextResponse.json(
      { error: "Only a super_admin can invite another super_admin" },
      { status: 403 }
    );
  }

  const { rawToken, tokenHash } = generateInviteToken();
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const normalizedEmail = parsed.data.email.toLowerCase();

  const admin = createAdminClient();
  const { data: invite, error } = await admin
    .from("admin_invites")
    .insert({
      email: normalizedEmail,
      role: parsed.data.role,
      token_hash: tokenHash,
      invited_by: auth.userId,
      expires_at: expiresAt,
    })
    .select("id, email, role, invited_by, expires_at, created_at")
    .single();

  if (error || !invite) {
    return NextResponse.json(
      { error: error?.message ?? "Failed to create invite" },
      { status: 400 }
    );
  }

  const inviteUrl = `${getSiteUrl()}/accept-invite?token=${rawToken}`;
  void sendInviteEmail(normalizedEmail, parsed.data.role, inviteUrl);

  await logAdminAction({
    actorId: auth.userId,
    actorEmail: auth.email,
    actorRole: auth.role,
    action: "invite.create",
    targetType: "invite",
    targetId: invite.id as string,
    details: { email: normalizedEmail, role: parsed.data.role, expiresAt },
  });

  return NextResponse.json(
    { ok: true, invite, inviteUrl },
    { status: 201 }
  );
}

export async function PATCH(request: Request) {
  const auth = await verifyAdminApi({ requireSuperAdmin: true });
  if (!auth.ok || !auth.userId) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = roleChangeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid role change input" },
      { status: 400 }
    );
  }

  const { targetUserId, role: newRole } = parsed.data;
  if (targetUserId === auth.userId) {
    return NextResponse.json(
      { error: "Users cannot change their own role" },
      { status: 403 }
    );
  }

  const admin = createAdminClient();
  const { data: target } = await admin
    .from("profiles")
    .select("id, role")
    .eq("id", targetUserId)
    .single();

  if (!target) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  if (target.role === "super_admin" && newRole !== "super_admin") {
    const { count } = await admin
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "super_admin");

    if ((count ?? 0) <= 1) {
      return NextResponse.json(
        { error: "The last super_admin cannot be demoted" },
        { status: 400 }
      );
    }
  }

  const { error } = await admin
    .from("profiles")
    .update({ role: newRole })
    .eq("id", targetUserId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await logAdminAction({
    actorId: auth.userId,
    actorEmail: auth.email,
    actorRole: auth.role,
    action: newRole === "super_admin" ? "role.grant" : "role.change",
    targetType: "profile",
    targetId: targetUserId,
    details: { previousRole: target.role, newRole },
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const auth = await verifyAdminApi();
  if (!auth.ok || !auth.userId) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(request.url);
  const inviteId = searchParams.get("inviteId");
  const userId = searchParams.get("userId");

  const admin = createAdminClient();

  if (inviteId) {
    const { data: invite } = await admin
      .from("admin_invites")
      .select("id, email, role, invited_by")
      .eq("id", inviteId)
      .single();

    if (!invite) {
      return NextResponse.json({ error: "Invite not found" }, { status: 404 });
    }

    if (auth.role !== "super_admin" && invite.invited_by !== auth.userId) {
      return NextResponse.json(
        { error: "You can only revoke invites you created" },
        { status: 403 }
      );
    }

    const { error } = await admin
      .from("admin_invites")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", inviteId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logAdminAction({
      actorId: auth.userId,
      actorEmail: auth.email,
      actorRole: auth.role,
      action: "invite.revoke",
      targetType: "invite",
      targetId: inviteId,
      details: { email: invite.email, role: invite.role },
    });

    return NextResponse.json({ ok: true });
  }

  if (userId) {
    if (userId === auth.userId) {
      return NextResponse.json(
        { error: "Users cannot remove their own role" },
        { status: 403 }
      );
    }

    const { data: target } = await admin
      .from("profiles")
      .select("id, role, invited_by")
      .eq("id", userId)
      .single();

    if (!target) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (target.role === "super_admin") {
      if (auth.role !== "super_admin") {
        return NextResponse.json(
          { error: "Only a super_admin can remove a super_admin" },
          { status: 403 }
        );
      }

      const { count } = await admin
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("role", "super_admin");

      if ((count ?? 0) <= 1) {
        return NextResponse.json(
          { error: "The last super_admin cannot be removed or demoted" },
          { status: 400 }
        );
      }
    } else if (
      auth.role !== "super_admin" &&
      target.invited_by !== auth.userId
    ) {
      return NextResponse.json(
        { error: "Admins can only remove admins they invited" },
        { status: 403 }
      );
    }

    const { error } = await admin
      .from("profiles")
      .update({ role: "customer" })
      .eq("id", userId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logAdminAction({
      actorId: auth.userId,
      actorEmail: auth.email,
      actorRole: auth.role,
      action: "role.revoke",
      targetType: "profile",
      targetId: userId,
      details: { previousRole: target.role, newRole: "customer" },
    });

    return NextResponse.json({ ok: true });
  }

  return NextResponse.json(
    { error: "Specify inviteId or userId" },
    { status: 400 }
  );
}
