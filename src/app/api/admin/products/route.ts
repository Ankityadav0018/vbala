import { NextResponse } from "next/server";
import { verifyAdminApi } from "@/lib/auth/require-admin";
import { logAdminAction } from "@/lib/auth/audit";
import { createAdminClient } from "@/lib/supabase/admin";
import { adminProductSchema } from "@/lib/validations/admin";

export async function POST(request: Request) {
  const auth = await verifyAdminApi();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = adminProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid product data" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("products")
    .insert(parsed.data)
    .select("*, categories(id, name, slug)")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await logAdminAction({
    actorId: auth.userId ?? null,
    actorEmail: auth.email,
    actorRole: auth.role,
    action: "product.create",
    targetType: "product",
    targetId: data.id as string,
    details: { name: data.name },
  });

  return NextResponse.json({ ok: true, product: data }, { status: 201 });
}
