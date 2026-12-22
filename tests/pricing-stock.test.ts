import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { computeServerOrderTotals } from "@/lib/checkout/pricing";
import { formatINR, getDiscountedPaise } from "@/lib/utils/format";

function mockAdminClient(rows: Record<string, unknown>[]) {
  return {
    from: () => ({
      select: () => ({
        in: async (_col: string, ids: string[]) => ({
          data: rows.filter((r) => ids.includes(r.id as string)),
          error: null,
        }),
      }),
    }),
  } as unknown as SupabaseClient;
}

describe("Price & Stock Calculation", () => {
  it("formats INR paise cleanly", () => {
    expect(formatINR(24900)).toBe("₹249");
    expect(formatINR(49950)).toBe("₹499.50");
  });

  it("computes discounted paise accurately", () => {
    expect(getDiscountedPaise(20000, 15)).toBe(17000);
    expect(getDiscountedPaise(20000, 0)).toBe(20000);
  });

  it("calculates server totals with flat shipping under ₹499", async () => {
    const admin = mockAdminClient([
      {
        id: "11111111-1111-4111-8111-111111111101",
        name: "Diya Set",
        price_paise: 20000,
        discount_percent: 10,
        stock: 10,
        images: [],
        is_active: true,
      },
    ]);

    const res = await computeServerOrderTotals(admin, [
      { productId: "11111111-1111-4111-8111-111111111101", quantity: 2 },
    ]);

    // 2 * 20000 = 40000 raw; 10% off -> 36000; < 49900 -> +4900 shipping
    expect(res.subtotalPaise).toBe(40000);
    expect(res.discountPaise).toBe(4000);
    expect(res.shippingPaise).toBe(4900);
    expect(res.totalPaise).toBe(40900);
  });

  it("applies free shipping at or above ₹499 and merges duplicate items", async () => {
    const admin = mockAdminClient([
      {
        id: "11111111-1111-4111-8111-111111111101",
        name: "Diya Set",
        price_paise: 30000,
        discount_percent: 0,
        stock: 5,
        images: [],
        is_active: true,
      },
    ]);

    const res = await computeServerOrderTotals(admin, [
      { productId: "11111111-1111-4111-8111-111111111101", quantity: 1 },
      { productId: "11111111-1111-4111-8111-111111111101", quantity: 1 },
    ]);

    expect(res.subtotalPaise).toBe(60000);
    expect(res.shippingPaise).toBe(0);
    expect(res.totalPaise).toBe(60000);
    expect(res.orderItems[0]?.quantity).toBe(2);
  });

  it("rejects insufficient stock", async () => {
    const admin = mockAdminClient([
      {
        id: "11111111-1111-4111-8111-111111111101",
        name: "Diya Set",
        price_paise: 20000,
        discount_percent: 0,
        stock: 2,
        images: [],
        is_active: true,
      },
    ]);

    await expect(
      computeServerOrderTotals(admin, [
        { productId: "11111111-1111-4111-8111-111111111101", quantity: 3 },
      ])
    ).rejects.toThrow(/Insufficient stock/);
  });

  it("rejects inactive products", async () => {
    const admin = mockAdminClient([
      {
        id: "11111111-1111-4111-8111-111111111101",
        name: "Hidden Diya",
        price_paise: 20000,
        discount_percent: 0,
        stock: 10,
        images: [],
        is_active: false,
      },
    ]);

    await expect(
      computeServerOrderTotals(admin, [
        { productId: "11111111-1111-4111-8111-111111111101", quantity: 1 },
      ])
    ).rejects.toThrow(/unavailable/);
  });
});
