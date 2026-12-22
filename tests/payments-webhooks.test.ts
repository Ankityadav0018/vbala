import crypto from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from "@/lib/razorpay/client";

const mocks = vi.hoisted(() => ({
  maybeSingle: vi.fn(),
  rpc: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle: mocks.maybeSingle }),
      }),
    }),
    rpc: mocks.rpc,
  }),
}));

import { POST as webhookPost } from "@/app/api/webhooks/razorpay/route";

describe("Razorpay Signature & Webhook Verification", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-role";
    process.env.RAZORPAY_KEY_SECRET = "test_key_secret";
    process.env.RAZORPAY_WEBHOOK_SECRET = "test_webhook_secret";
  });

  it("verifies Razorpay payment HMAC signature", () => {
    const sig = crypto
      .createHmac("sha256", "test_key_secret")
      .update("order_123|pay_456")
      .digest("hex");

    expect(
      verifyRazorpayPaymentSignature({
        razorpayOrderId: "order_123",
        razorpayPaymentId: "pay_456",
        razorpaySignature: sig,
      })
    ).toBe(true);

    expect(
      verifyRazorpayPaymentSignature({
        razorpayOrderId: "order_123",
        razorpayPaymentId: "pay_456",
        razorpaySignature: "tampered",
      })
    ).toBe(false);
  });

  it("rejects webhook with invalid signature (401)", async () => {
    const req = new Request("http://localhost:3000/api/webhooks/razorpay", {
      method: "POST",
      headers: { "x-razorpay-signature": "invalid" },
      body: JSON.stringify({ event: "payment.captured" }),
    });
    const res = await webhookPost(req);
    expect(res.status).toBe(401);
  });

  it("processes valid payment.captured webhook idempotently", async () => {
    const payload = JSON.stringify({
      event: "payment.captured",
      payload: {
        payment: {
          entity: { id: "pay_999", order_id: "order_999" },
        },
      },
    });
    const sig = crypto
      .createHmac("sha256", "test_webhook_secret")
      .update(payload)
      .digest("hex");

    expect(verifyRazorpayWebhookSignature(payload, sig)).toBe(true);

    mocks.maybeSingle.mockResolvedValue({ data: { id: "vbala-order-1" } });
    mocks.rpc.mockResolvedValue({
      data: { status: "confirmed" },
      error: null,
    });

    const req = new Request("http://localhost:3000/api/webhooks/razorpay", {
      method: "POST",
      headers: {
        "x-razorpay-signature": sig,
        "x-razorpay-event-id": "evt_unique_1",
      },
      body: payload,
    });

    const res = await webhookPost(req);
    const json = (await res.json()) as { ok: boolean; result: { status: string } };
    expect(res.status).toBe(200);
    expect(json.ok).toBe(true);
    expect(mocks.rpc).toHaveBeenCalledWith(
      "confirm_razorpay_payment_atomic",
      expect.objectContaining({
        p_order_id: "vbala-order-1",
        p_event_id: "evt_unique_1",
      })
    );
  });
});
