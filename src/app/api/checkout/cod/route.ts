import { NextResponse } from "next/server";
import { createClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  computeServerOrderTotals,
  generateOrderNumber,
} from "@/lib/checkout/pricing";
import { checkoutRequestSchema } from "@/lib/validations/checkout";
import { sendVbalaOrderEmail } from "@/lib/email/order-email";
import { checkRateLimit, rateLimitResponse } from "@/lib/security/rate-limit";

export async function POST(request: Request) {
  const rl = checkRateLimit(request, {
    key: "checkout-cod",
    limit: 10,
    windowMs: 60_000,
  });
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);
  if (!isSupabaseServerConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      {
        error:
          "Checkout requires Supabase keys (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY) in .env.local.",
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
      { error: "Please sign in to place your Vbala order." },
      { status: 401 }
    );
  }

  const admin = createAdminClient();

  try {
    const totals = await computeServerOrderTotals(admin, parsed.data.items);
    const orderNumber = generateOrderNumber();

    const { data: order, error: orderErr } = await admin
      .from("orders")
      .insert({
        order_number: orderNumber,
        user_id: user.id,
        status: "confirmed",
        payment_method: "cod",
        payment_status: "pending",
        subtotal_paise: totals.subtotalPaise,
        discount_paise: totals.discountPaise,
        shipping_paise: totals.shippingPaise,
        total_paise: totals.totalPaise,
        shipping_address: parsed.data.shippingAddress,
      })
      .select("id, order_number")
      .single();

    if (orderErr || !order) {
      return NextResponse.json(
        { error: "Could not create COD order. Please try again." },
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

    // Atomically decrement stock
    const { error: stockErr } = await admin.rpc("decrement_stock_for_order", {
      p_order_id: order.id,
    });

    if (stockErr) {
      await admin.from("orders").delete().eq("id", order.id);
      return NextResponse.json(
        { error: stockErr.message || "Insufficient stock for one or more items." },
        { status: 409 }
      );
    }

    if (user.email) {
      void sendVbalaOrderEmail({
        to: user.email,
        customerName: parsed.data.shippingAddress.full_name,
        orderNumber: order.order_number,
        status: "confirmed",
        paymentMethod: "cod",
        totalPaise: totals.totalPaise,
      });
    }

    return NextResponse.json({
      ok: true,
      orderId: order.id,
      orderNumber: order.order_number,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to place COD order.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
