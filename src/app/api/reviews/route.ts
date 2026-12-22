import { NextResponse } from "next/server";
import { createClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { reviewSchema } from "@/lib/validations/storefront";
import { checkRateLimit, rateLimitResponse } from "@/lib/security/rate-limit";

export async function POST(request: Request) {
  const rl = checkRateLimit(request, {
    key: "reviews",
    limit: 5,
    windowMs: 60_000,
  });
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);
  if (!isSupabaseServerConfigured()) {
    return NextResponse.json(
      { error: "Reviews require a connected Supabase backend." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid review input" },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Sign in required to submit a review." },
      { status: 401 }
    );
  }

  // Server-side verified buyer check (in addition to RLS)
  const { data: verifiedOrder } = await supabase
    .from("orders")
    .select("id, order_items!inner(product_id)")
    .eq("id", parsed.data.orderId)
    .eq("user_id", user.id)
    .eq("status", "delivered")
    .eq("order_items.product_id", parsed.data.productId)
    .maybeSingle();

  if (!verifiedOrder) {
    return NextResponse.json(
      {
        error:
          "Only customers with a delivered Vbala order for this item can post a review.",
      },
      { status: 403 }
    );
  }

  const { error } = await supabase.from("reviews").insert({
    product_id: parsed.data.productId,
    user_id: user.id,
    order_id: parsed.data.orderId,
    rating: parsed.data.rating,
    title: parsed.data.title,
    body: parsed.data.body,
    is_verified_purchase: true,
  });

  if (error) {
    return NextResponse.json(
      { error: error.message || "Unable to save review." },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true });
}
