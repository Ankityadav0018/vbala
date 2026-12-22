import { NextResponse } from "next/server";
import { createClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyRazorpayPaymentSignature } from "@/lib/razorpay/client";
import { razorpayVerifySchema } from "@/lib/validations/checkout";
import { sendVbalaOrderEmail } from "@/lib/email/order-email";

export async function POST(request: Request) {
  if (!isSupabaseServerConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      { error: "Supabase keys are not configured." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = razorpayVerifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid verification payload" },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const isValid = verifyRazorpayPaymentSignature({
    razorpayOrderId: parsed.data.razorpay_order_id,
    razorpayPaymentId: parsed.data.razorpay_payment_id,
    razorpaySignature: parsed.data.razorpay_signature,
  });

  if (!isValid) {
    return NextResponse.json(
      { error: "Razorpay signature verification failed." },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data: order } = await admin
    .from("orders")
    .select("id, order_number, total_paise, shipping_address, user_id, razorpay_order_id")
    .eq("id", parsed.data.orderId)
    .single();

  if (
    !order ||
    order.user_id !== user.id ||
    order.razorpay_order_id !== parsed.data.razorpay_order_id
  ) {
    return NextResponse.json({ error: "Order mismatch." }, { status: 403 });
  }

  const { data: rpcResult, error: rpcErr } = await admin.rpc(
    "confirm_razorpay_payment_atomic",
    {
      p_order_id: order.id,
      p_razorpay_payment_id: parsed.data.razorpay_payment_id,
      p_event_id: `verify_${parsed.data.razorpay_payment_id}`,
      p_event_type: "client.verify",
      p_payload: parsed.data,
    }
  );

  if (rpcErr) {
    return NextResponse.json(
      { error: rpcErr.message || "Could not confirm order." },
      { status: 409 }
    );
  }

  if (user.email) {
    const addr = order.shipping_address as { full_name?: string } | null;
    void sendVbalaOrderEmail({
      to: user.email,
      customerName: addr?.full_name ?? "Customer",
      orderNumber: order.order_number,
      status: "confirmed",
      paymentMethod: "razorpay",
      totalPaise: order.total_paise,
    });
  }

  return NextResponse.json({ ok: true, orderId: order.id, result: rpcResult });
}
