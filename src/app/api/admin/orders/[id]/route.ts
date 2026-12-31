import { NextResponse } from "next/server";
import { verifyAdminApi } from "@/lib/auth/require-admin";
import { logAdminAction } from "@/lib/auth/audit";
import { createAdminClient } from "@/lib/supabase/admin";
import { adminOrderUpdateSchema } from "@/lib/validations/admin";
import { sendVbalaOrderEmail } from "@/lib/email/order-email";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await verifyAdminApi();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = adminOrderUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid order update" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data: updated, error } = await admin
    .from("orders")
    .update({
      status: parsed.data.status,
      ...(parsed.data.payment_status
        ? { payment_status: parsed.data.payment_status }
        : {}),
      tracking_number: parsed.data.tracking_number ?? null,
      tracking_url: parsed.data.tracking_url || null,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error || !updated) {
    return NextResponse.json(
      { error: error?.message ?? "Order not found" },
      { status: 400 }
    );
  }

  await logAdminAction({
    actorId: auth.userId ?? null,
    actorEmail: auth.email,
    actorRole: auth.role,
    action:
      parsed.data.payment_status === "refunded"
        ? "order.refund"
        : "order.update",
    targetType: "order",
    targetId: id,
    details: {
      orderNumber: updated.order_number,
      status: parsed.data.status,
      paymentStatus: parsed.data.payment_status,
    },
  });

  // Send status update email if user email is available
  const { data: userRes } = await admin.auth.admin.getUserById(
    updated.user_id as string
  );
  const customerEmail = userRes?.user?.email;
  if (customerEmail) {
    const addr = updated.shipping_address as { full_name?: string } | null;
    void sendVbalaOrderEmail({
      to: customerEmail,
      customerName: addr?.full_name ?? "Customer",
      orderNumber: updated.order_number as string,
      status: updated.status as string,
      paymentMethod: updated.payment_method as "razorpay" | "cod",
      totalPaise: updated.total_paise as number,
      trackingNumber: updated.tracking_number as string | null,
      trackingUrl: updated.tracking_url as string | null,
    });
  }

  return NextResponse.json({ ok: true, order: updated });
}
