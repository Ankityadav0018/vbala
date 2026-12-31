import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyAdminApi } from "@/lib/auth/require-admin";
import { logAdminAction } from "@/lib/auth/audit";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSiteUrl } from "@/lib/utils/site-url";

const customerActionSchema = z.object({
  action: z.enum(["block", "unblock", "send_password_reset"]),
});

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await verifyAdminApi();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await params;
  const admin = createAdminClient();

  const [
    { data: profile },
    { data: authUserRes },
    { data: addresses },
    { data: orders },
    { data: wishlists },
    { data: cartItems },
    { data: reviews },
  ] = await Promise.all([
    admin
      .from("profiles")
      .select("id, full_name, phone, role, is_blocked, blocked_at, created_at")
      .eq("id", id)
      .single(),
    admin.auth.admin.getUserById(id),
    admin.from("addresses").select("*").eq("user_id", id),
    admin
      .from("orders")
      .select("id, order_number, status, payment_method, payment_status, total_paise, razorpay_order_id, razorpay_payment_id, created_at")
      .eq("user_id", id)
      .order("created_at", { ascending: false }),
    admin
      .from("wishlists")
      .select("id, product_id, created_at, products(name, slug)")
      .eq("user_id", id),
    admin
      .from("cart_items")
      .select("id, product_id, quantity, products(name, slug)")
      .eq("user_id", id),
    admin
      .from("reviews")
      .select("id, product_id, rating, comment, created_at, products(name)")
      .eq("user_id", id)
      .order("created_at", { ascending: false }),
  ]);

  if (!profile) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const user = authUserRes?.user;

  return NextResponse.json({
    ok: true,
    customer: {
      ...profile,
      email: user?.email ?? null,
      last_sign_in_at: user?.last_sign_in_at ?? null,
      addresses: addresses ?? [],
      orders: orders ?? [],
      wishlists: wishlists ?? [],
      cartItems: cartItems ?? [],
      reviews: reviews ?? [],
    },
  });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await verifyAdminApi();
  if (!auth.ok || !auth.userId) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = customerActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid action" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data: target } = await admin
    .from("profiles")
    .select("id, role, is_blocked")
    .eq("id", id)
    .single();

  if (!target) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  if (parsed.data.action === "send_password_reset") {
    const { data: userRes } = await admin.auth.admin.getUserById(id);
    const email = userRes?.user?.email;
    if (!email) {
      return NextResponse.json(
        { error: "User has no email address" },
        { status: 400 }
      );
    }

    const { error } = await admin.auth.resetPasswordForEmail(email, {
      redirectTo: `${getSiteUrl()}/auth/callback`,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logAdminAction({
      actorId: auth.userId,
      actorEmail: auth.email,
      actorRole: auth.role,
      action: "auth.password_reset",
      targetType: "profile",
      targetId: id,
      details: { email },
    });

    return NextResponse.json({ ok: true, message: "Password reset link sent" });
  }

  if (id === auth.userId) {
    return NextResponse.json(
      { error: "You cannot block or unblock yourself" },
      { status: 403 }
    );
  }

  if (target.role === "super_admin" && auth.role !== "super_admin") {
    return NextResponse.json(
      { error: "Only a super_admin can block or unblock a super_admin" },
      { status: 403 }
    );
  }

  const shouldBlock = parsed.data.action === "block";
  const { error: updateErr } = await admin
    .from("profiles")
    .update({
      is_blocked: shouldBlock,
      blocked_at: shouldBlock ? new Date().toISOString() : null,
    })
    .eq("id", id);

  if (updateErr) {
    return NextResponse.json({ error: updateErr.message }, { status: 400 });
  }

  await admin.auth.admin.updateUserById(id, {
    ban_duration: shouldBlock ? "876000h" : "none",
  });

  await logAdminAction({
    actorId: auth.userId,
    actorEmail: auth.email,
    actorRole: auth.role,
    action: shouldBlock ? "user.block" : "user.unblock",
    targetType: "profile",
    targetId: id,
  });

  return NextResponse.json({ ok: true, is_blocked: shouldBlock });
}
