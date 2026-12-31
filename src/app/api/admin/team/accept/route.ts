import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserProfile } from "@/lib/auth/require-admin";
import { hashInviteToken } from "@/lib/auth/invite-token";
import { logAdminAction } from "@/lib/auth/audit";
import { createAdminClient, isAdminClientConfigured } from "@/lib/supabase/admin";

const acceptSchema = z.object({
  token: z.string().min(16, "Invalid invite token"),
});

export async function POST(request: Request) {
  if (!isAdminClientConfigured()) {
    return NextResponse.json(
      { error: "Supabase admin client is not configured" },
      { status: 503 }
    );
  }

  const session = await getCurrentUserProfile();
  if (!session || !session.email) {
    return NextResponse.json(
      { error: "Please sign in first to accept this invite" },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = acceptSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid token" },
      { status: 400 }
    );
  }

  const tokenHash = hashInviteToken(parsed.data.token);
  const admin = createAdminClient();

  const { data: invite } = await admin
    .from("admin_invites")
    .select("*")
    .eq("token_hash", tokenHash)
    .single();

  if (!invite) {
    return NextResponse.json({ error: "Invite not found" }, { status: 404 });
  }

  if (invite.revoked_at) {
    return NextResponse.json(
      { error: "This invite has been revoked" },
      { status: 410 }
    );
  }

  if (invite.accepted_at) {
    return NextResponse.json(
      { error: "This invite has already been used" },
      { status: 410 }
    );
  }

  if (new Date(invite.expires_at as string).getTime() <= Date.now()) {
    return NextResponse.json(
      { error: "This invite link has expired (24-hour limit)" },
      { status: 410 }
    );
  }

  if (
    (invite.email as string).toLowerCase() !== session.email.toLowerCase()
  ) {
    return NextResponse.json(
      {
        error: `This invite is for ${invite.email}. You are signed in as ${session.email}.`,
      },
      { status: 403 }
    );
  }

  const { error: updateErr } = await admin
    .from("profiles")
    .update({
      role: invite.role,
      invited_by: invite.invited_by,
    })
    .eq("id", session.userId);

  if (updateErr) {
    return NextResponse.json({ error: updateErr.message }, { status: 400 });
  }

  await admin
    .from("admin_invites")
    .update({ accepted_at: new Date().toISOString() })
    .eq("id", invite.id);

  await logAdminAction({
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: invite.role as string,
    action: "invite.accept",
    targetType: "invite",
    targetId: invite.id as string,
    details: { role: invite.role, invitedBy: invite.invited_by },
  });

  return NextResponse.json({ ok: true, role: invite.role });
}
