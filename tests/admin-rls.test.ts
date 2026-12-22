import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  profileSingle: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  isSupabaseServerConfigured: () => true,
  createClient: async () => ({
    auth: { getUser: mocks.getUser },
    from: () => ({
      select: () => ({
        eq: () => ({ single: mocks.profileSingle }),
      }),
    }),
  }),
}));

import { verifyAdminApi } from "@/lib/auth/require-admin";
import { POST as adminProductPost } from "@/app/api/admin/products/route";

describe("Admin Access & RLS Policy Verification", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks unauthenticated API calls with 401", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null } });
    const res = await verifyAdminApi();
    expect(res.ok).toBe(false);
    expect(res.status).toBe(401);
  });

  it("blocks customer role from admin APIs with 403", async () => {
    mocks.getUser.mockResolvedValue({
      data: { user: { id: "cust-1", email: "c@vbala.in" } },
    });
    mocks.profileSingle.mockResolvedValue({
      data: { id: "cust-1", role: "customer" },
    });

    const req = new Request("http://localhost:3000/api/admin/products", {
      method: "POST",
      body: JSON.stringify({}),
    });
    const res = await adminProductPost(req);
    expect(res.status).toBe(403);
  });

  it("allows admin role in verifyAdminApi", async () => {
    mocks.getUser.mockResolvedValue({
      data: { user: { id: "admin-1", email: "admin@vbala.in" } },
    });
    mocks.profileSingle.mockResolvedValue({
      data: { id: "admin-1", role: "admin" },
    });

    const res = await verifyAdminApi();
    expect(res.ok).toBe(true);
    expect(res.status).toBe(200);
  });

  it("enables RLS on all 12 tables and defines atomic RPCs in migrations", () => {
    const rlsSql = fs.readFileSync(
      path.resolve(process.cwd(), "supabase/migrations/0002_rls_policies.sql"),
      "utf8"
    );
    const rpcSql = fs.readFileSync(
      path.resolve(process.cwd(), "supabase/migrations/0003_atomic_rpcs.sql"),
      "utf8"
    );

    const rlsMatches = rlsSql.match(/enable row level security/gi) ?? [];
    expect(rlsMatches.length).toBe(12);
    expect(rlsSql).toContain("public.is_admin()");
    expect(rlsSql).toContain("Verified buyers can insert review");

    expect(rpcSql).toContain("decrement_stock_for_order");
    expect(rpcSql).toContain("confirm_razorpay_payment_atomic");
  });
});
