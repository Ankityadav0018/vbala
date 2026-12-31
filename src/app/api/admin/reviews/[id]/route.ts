import { NextResponse } from "next/server";
import { verifyAdminApi } from "@/lib/auth/require-admin";
import { logAdminAction } from "@/lib/auth/audit";
import { createAdminClient } from "@/lib/supabase/admin";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await verifyAdminApi();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await params;
  const admin = createAdminClient();
  const { error } = await admin.from("reviews").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await logAdminAction({
    actorId: auth.userId ?? null,
    actorEmail: auth.email,
    actorRole: auth.role,
    action: "review.delete",
    targetType: "review",
    targetId: id,
  });

  return NextResponse.json({ ok: true });
}
