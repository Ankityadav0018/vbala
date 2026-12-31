import { NextResponse } from "next/server";
import { createClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  computeServerOrderTotals,
  generateOrderNumber,
} from "@/lib/checkout/pricing";
import {
  createRazorpayClient,
  isRazorpayConfigured,
} from "@/lib/razorpay/client";
import { checkoutRequestSchema } from "@/lib/validations/checkout";
import { checkRateLimit, rateLimitResponse } from "@/lib/security/rate-limit";

export async function POST(request: Request) {
  const rl = checkRateLimit(request, {
    key: "checkout-razorpay",
    limit: 10,
    windowMs: 60_000,
  });
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);
  if (!isSupabaseServerConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      { error: "Supabase keys are not configured in .env.local." },
      { status: 503 }
    );
  }

  if (!isRazorpayConfigured()) {
    return NextResponse.json(
      {
        error:
          "Razorpay Test Mode keys (NEXT_PUBLIC_RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET) are not configured in .env.local.",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = checkoutRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid checkout input" },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to pay with Razorpay." },
      { status: 401 }
    );
  }

  const admin = createAdminClient();

  try {
    const totals = await computeServerOrderTotals(admin, parsed.data.items);
    const orderNumber = generateOrderNumber();
    const razorpay = createRazorpayClient();

    const rzpOrder = await razorpay.orders.create({
      amount: totals.totalPaise,
      currency: "INR",
      receipt: orderNumber,
    });

    const { data: order, error: orderErr } = await admin
      .from("orders")
      .insert({
        order_number: orderNumber,
        user_id: user.id,
        status: "pending",
        payment_method: "razorpay",
        payment_status: "pending",
        subtotal_paise: totals.subtotalPaise,
        discount_paise: totals.discountPaise,
        shipping_paise: totals.shippingPaise,
        total_paise: totals.totalPaise,
        shipping_address: parsed.data.shippingAddress,
        razorpay_order_id: rzpOrder.id,
      })
      .select("id, order_number")
      .single();

    if (orderErr || !order) {
      return NextResponse.json(
        { error: "Could not initialize Vbala order." },
        { status: 500 }
      );
    }

    const itemsPayload = totals.orderItems.map((item) => ({
      order_id: order.id,
      ...item,
    }));

    const { error: itemsErr } = await admin
      .from("order_items")
      .insert(itemsPayload);

    if (itemsErr) {
      await admin.from("orders").delete().eq("id", order.id);
      return NextResponse.json(
        { error: "Could not save order items." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      razorpayOrderId: rzpOrder.id,
      amountPaise: totals.totalPaise,
      orderId: order.id,
      orderNumber: order.order_number,
    });
  } catch (err) {
    console.error("Razorpay checkout failed", err);
    const razorpayError = err as {
      error?: { description?: string };
      description?: string;
    };
    const message =
      razorpayError?.error?.description ??
      razorpayError?.description ??
      (err instanceof Error ? err.message : "Unable to start Razorpay checkout.");
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
