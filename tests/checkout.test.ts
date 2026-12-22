import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimitBuckets } from "@/lib/security/rate-limit";

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  rpc: vi.fn(),
  insertOrder: vi.fn(),
  insertItems: vi.fn(),
  deleteOrder: vi.fn(),
  productsIn: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  isSupabaseServerConfigured: () => true,
  createClient: async () => ({
    auth: { getUser: mocks.getUser },
  }),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: (table: string) => {
      if (table === "products") {
        return {
          select: () => ({ in: mocks.productsIn }),
        };
      }
      if (table === "orders") {
        return {
          insert: () => ({ select: () => ({ single: mocks.insertOrder }) }),
          delete: () => ({ eq: mocks.deleteOrder }),
        };
      }
      if (table === "order_items") {
        return { insert: mocks.insertItems };
      }
      return {};
    },
    rpc: mocks.rpc,
  }),
}));

import { POST as codPost } from "@/app/api/checkout/cod/route";

const VALID_BODY = {
  items: [{ productId: "11111111-1111-4111-8111-111111111101", quantity: 2 }],
  shippingAddress: {
    full_name: "Aarav Sharma",
    phone: "9876543210",
    line1: "14 MG Road",
    city: "Jaipur",
    state: "Rajasthan",
    pincode: "302001",
  },
};

describe("Checkout COD Route", () => {
  beforeEach(() => {
    resetRateLimitBuckets();
    vi.clearAllMocks();
    process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-role";
  });

  it("rejects invalid Indian pincode with 400", async () => {
    const req = new Request("http://localhost:3000/api/checkout/cod", {
      method: "POST",
      body: JSON.stringify({
        ...VALID_BODY,
        shippingAddress: { ...VALID_BODY.shippingAddress, pincode: "000123" },
      }),
    });
    const res = await codPost(req);
    expect(res.status).toBe(400);
  });

  it("rejects unauthenticated users with 401", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null } });
    const req = new Request("http://localhost:3000/api/checkout/cod", {
      method: "POST",
      body: JSON.stringify(VALID_BODY),
    });
    const res = await codPost(req);
    expect(res.status).toBe(401);
  });

  it("rolls back order and returns 409 if atomic stock decrement fails", async () => {
    mocks.getUser.mockResolvedValue({
      data: { user: { id: "user-1", email: "a@vbala.in" } },
    });
    mocks.productsIn.mockResolvedValue({
      data: [
        {
          id: "11111111-1111-4111-8111-111111111101",
          name: "Diya Set",
          price_paise: 25000,
          discount_percent: 0,
          stock: 5,
          images: [],
          is_active: true,
        },
      ],
      error: null,
    });
    mocks.insertOrder.mockResolvedValue({
      data: { id: "order-1", order_number: "VBL-2026-100001" },
      error: null,
    });
    mocks.insertItems.mockResolvedValue({ error: null });
    mocks.rpc.mockResolvedValue({ error: { message: "Insufficient stock" } });
    mocks.deleteOrder.mockResolvedValue({ error: null });

    const req = new Request("http://localhost:3000/api/checkout/cod", {
      method: "POST",
      body: JSON.stringify(VALID_BODY),
    });
    const res = await codPost(req);
    expect(res.status).toBe(409);
    expect(mocks.deleteOrder).toHaveBeenCalledWith("id", "order-1");
  });

  it("creates COD order and decrements stock atomically", async () => {
    mocks.getUser.mockResolvedValue({
      data: { user: { id: "user-1", email: "a@vbala.in" } },
    });
    mocks.productsIn.mockResolvedValue({
      data: [
        {
          id: "11111111-1111-4111-8111-111111111101",
          name: "Diya Set",
          price_paise: 25000,
          discount_percent: 0,
          stock: 5,
          images: [],
          is_active: true,
        },
      ],
      error: null,
    });
    mocks.insertOrder.mockResolvedValue({
      data: { id: "order-1", order_number: "VBL-2026-100001" },
      error: null,
    });
    mocks.insertItems.mockResolvedValue({ error: null });
    mocks.rpc.mockResolvedValue({ error: null });

    const req = new Request("http://localhost:3000/api/checkout/cod", {
      method: "POST",
      body: JSON.stringify(VALID_BODY),
    });
    const res = await codPost(req);
    const json = (await res.json()) as { ok: boolean; orderNumber: string };
    expect(res.status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.orderNumber).toBe("VBL-2026-100001");
  });
});
