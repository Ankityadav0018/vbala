import { NextResponse } from "next/server";
import { createClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { enquirySchema } from "@/lib/validations/storefront";
import { checkRateLimit, rateLimitResponse } from "@/lib/security/rate-limit";

export async function POST(request: Request) {
  const rl = checkRateLimit(request, {
    key: "enquiries",
    limit: 5,
    windowMs: 60_000,
  });
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = enquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid form input" },
      { status: 400 }
    );
  }

  if (!isSupabaseServerConfigured()) {
    return NextResponse.json({
      ok: true,
      message:
        "Enquiry received (demo mode — connect Supabase to store enquiries).",
    });
  }

  const supabase = await createClient();
  const { error } = await supabase.from("enquiries").insert({
    type: parsed.data.type,
    name: parsed.data.name,
    email: parsed.data.email,
    phone: parsed.data.phone,
    company: parsed.data.company || null,
    quantity_estimate: parsed.data.quantityEstimate || null,
    message: parsed.data.message,
  });

  if (error) {
    return NextResponse.json(
      { error: "Could not submit enquiry. Please try again." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    message: "Thank you! Our Vbala team will reach out shortly.",
  });
}
