import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  profileSingle: vi.fn(),
  getAal: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  isSupabaseServerConfigured: () => true,
  createClient: async () => ({
    auth: {
      getUser: mocks.getUser,
      mfa: {
        getAuthenticatorAssuranceLevel: mocks.getAal,
      },
    },
    from: () => ({
      select: () => ({
        eq: () => ({ single: mocks.profileSingle }),
      }),
    }),
  }),
}));

vi.mock("@/lib/supabase/admin", () => ({
  isAdminClientConfigured: () => true,
  createAdminClient: () => ({
    from: () => ({
      insert: async () => ({ error: null }),
    }),
  }),
}));

import { verifyAdminApi } from "@/lib/auth/require-admin";
import { POST as adminProductPost } from "@/app/api/admin/products/route";
import {
  GET as adminTeamGet,
  POST as adminTeamPost,
  PATCH as adminTeamPatch,
} from "@/app/api/admin/team/route";
import { GET as adminExportGet } from "@/app/api/admin/export/route";
import { PATCH as adminCustomerPatch } from "@/app/api/admin/customers/[id]/route";

describe("Admin Access, Roles, 2FA & RLS Policy Verification", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getAal.mockResolvedValue({
      data: { currentLevel: "aal2", nextLevel: "aal2" },
    });
  });

  it("blocks unauthenticated API calls with 401", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null } });
    const res = await verifyAdminApi();
    expect(res.ok).toBe(false);
    expect(res.status).toBe(401);
  });

  it("blocks customer role from all admin APIs with 403", async () => {
    mocks.getUser.mockResolvedValue({
      data: { user: { id: "cust-1", email: "c@vbala.in" } },
    });
    mocks.profileSingle.mockResolvedValue({
      data: { id: "cust-1", role: "customer", is_blocked: false },
    });

    const prodRes = await adminProductPost(
      new Request("http://localhost:3000/api/admin/products", {
        method: "POST",
        body: JSON.stringify({}),
      })
    );
    expect(prodRes.status).toBe(403);

    const teamRes = await adminTeamGet();
    expect(teamRes.status).toBe(403);

    const exportRes = await adminExportGet(
      new Request("http://localhost:3000/api/admin/export?type=orders")
    );
    expect(exportRes.status).toBe(403);

    const custRes = await adminCustomerPatch(
      new Request("http://localhost:3000/api/admin/customers/cust-2", {
        method: "PATCH",
        body: JSON.stringify({ action: "block" }),
      }),
      { params: Promise.resolve({ id: "cust-2" }) }
    );
    expect(custRes.status).toBe(403);
  });

  it("blocks admin without 2FA (aal1) with 403", async () => {
    mocks.getUser.mockResolvedValue({
      data: { user: { id: "admin-1", email: "admin@vbala.in" } },
    });
    mocks.profileSingle.mockResolvedValue({
      data: { id: "admin-1", role: "admin", is_blocked: false },
    });
    mocks.getAal.mockResolvedValue({
      data: { currentLevel: "aal1", nextLevel: "aal2" },
    });

    const res = await verifyAdminApi();
    expect(res.ok).toBe(false);
    expect(res.status).toBe(403);
    expect(res.error).toContain("2FA");
  });

  it("allows admin with 2FA (aal2) in verifyAdminApi, but blocks super_admin actions", async () => {
    mocks.getUser.mockResolvedValue({
      data: { user: { id: "admin-1", email: "admin@vbala.in" } },
    });
    mocks.profileSingle.mockResolvedValue({
      data: { id: "admin-1", role: "admin", is_blocked: false },
    });

    const res = await verifyAdminApi();
    expect(res.ok).toBe(true);
    expect(res.status).toBe(200);

    const inviteSuperRes = await adminTeamPost(
      new Request("http://localhost:3000/api/admin/team", {
        method: "POST",
        body: JSON.stringify({
          email: "other@vbala.in",
          role: "super_admin",
        }),
      })
    );
    expect(inviteSuperRes.status).toBe(403);

    const roleChangeRes = await adminTeamPatch(
      new Request("http://localhost:3000/api/admin/team", {
        method: "PATCH",
        body: JSON.stringify({
          targetUserId: "00000000-0000-4000-8000-000000000002",
          role: "super_admin",
        }),
      })
    );
    expect(roleChangeRes.status).toBe(403);
  });

  it("prevents super_admin from changing their own role", async () => {
    const selfId = "00000000-0000-4000-8000-000000000001";
    mocks.getUser.mockResolvedValue({
      data: { user: { id: selfId, email: "owner@vbala.in" } },
    });
    mocks.profileSingle.mockResolvedValue({
      data: { id: selfId, role: "super_admin", is_blocked: false },
    });

    const res = await adminTeamPatch(
      new Request("http://localhost:3000/api/admin/team", {
        method: "PATCH",
        body: JSON.stringify({
          targetUserId: selfId,
          role: "admin",
        }),
      })
    );
    expect(res.status).toBe(403);
  });

  it("enables RLS on all tables, protects last super_admin, and makes audit log immutable", () => {
    const rlsSql = fs.readFileSync(
      path.resolve(process.cwd(), "supabase/migrations/0002_rls_policies.sql"),
      "utf8"
    );
    const rpcSql = fs.readFileSync(
      path.resolve(process.cwd(), "supabase/migrations/0003_atomic_rpcs.sql"),
      "utf8"
    );
    const rolesSql = fs.readFileSync(
      path.resolve(
        process.cwd(),
        "supabase/migrations/0004_admin_roles_audit.sql"
      ),
      "utf8"
    );

    const rlsMatches = rlsSql.match(/enable row level security/gi) ?? [];
    expect(rlsMatches.length).toBe(12);
    expect(rlsSql).toContain("public.is_admin()");
    expect(rlsSql).toContain("Verified buyers can insert review");

    expect(rpcSql).toContain("decrement_stock_for_order");
    expect(rpcSql).toContain("confirm_razorpay_payment_atomic");

    expect(rolesSql).toContain("super_admin");
    expect(rolesSql).toContain("protect_last_super_admin");
    expect(rolesSql).toContain("admin_invites");
    expect(rolesSql).toContain("admin_audit_logs");
    expect(rolesSql).toContain("prevent_audit_log_mutation");
  });
});
