import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyRazorpayWebhookSignature } from "@/lib/razorpay/client";

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
      };
    };
  };
}

export async function POST(request: Request) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      { error: "Supabase service role not configured" },
      { status: 503 }
    );
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature");
  const eventId = request.headers.get("x-razorpay-event-id");

  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    return NextResponse.json(
      { error: "Invalid Razorpay webhook signature" },
      { status: 401 }
    );
  }

  let parsed: RazorpayWebhookPayload;
  try {
    parsed = JSON.parse(rawBody) as RazorpayWebhookPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const eventType = parsed.event ?? "";
  if (eventType !== "payment.captured" && eventType !== "order.paid") {
    return NextResponse.json({ ok: true, ignored: eventType });
  }

  const paymentEntity = parsed.payload?.payment?.entity;
  const rzpOrderId = paymentEntity?.order_id;
  const rzpPaymentId = paymentEntity?.id;

  if (!rzpOrderId || !rzpPaymentId) {
    return NextResponse.json({ ok: true, ignored: "missing_ids" });
  }

  const admin = createAdminClient();
  const { data: order } = await admin
    .from("orders")
    .select("id")
    .eq("razorpay_order_id", rzpOrderId)
    .maybeSingle();

  if (!order) {
    return NextResponse.json({ ok: true, ignored: "order_not_found" });
  }

  const dedupEventId = eventId || `wh_${rzpPaymentId}_${eventType}`;
  const { data: rpcResult, error: rpcErr } = await admin.rpc(
    "confirm_razorpay_payment_atomic",
    {
      p_order_id: order.id,
      p_razorpay_payment_id: rzpPaymentId,
      p_event_id: dedupEventId,
      p_event_type: eventType,
      p_payload: parsed,
    }
  );

  if (rpcErr) {
    return NextResponse.json(
      { error: rpcErr.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, result: rpcResult });
}
