import { NextResponse } from "next/server";
import { verifyAdminApi } from "@/lib/auth/require-admin";
import { logAdminAction } from "@/lib/auth/audit";
import { createAdminClient } from "@/lib/supabase/admin";

function escapeCsv(value: unknown): string {
  const str = value == null ? "" : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(request: Request) {
  const auth = await verifyAdminApi();
  if (!auth.ok || !auth.userId) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") === "customers" ? "customers" : "orders";
  const admin = createAdminClient();

  let csv = "";
  let rowCount = 0;

  if (type === "orders") {
    const { data: orders } = await admin
      .from("orders")
      .select(
        "order_number, status, payment_method, payment_status, total_paise, razorpay_order_id, razorpay_payment_id, created_at"
      )
      .order("created_at", { ascending: false });

    const header = [
      "Order Number",
      "Status",
      "Payment Method",
      "Payment Status",
      "Total INR",
      "Razorpay Order ID",
      "Razorpay Payment ID",
      "Created At",
    ];
    const rows = (orders ?? []).map((o) => [
      o.order_number,
      o.status,
      o.payment_method,
      o.payment_status,
      ((o.total_paise as number) / 100).toFixed(2),
      o.razorpay_order_id ?? "",
      o.razorpay_payment_id ?? "",
      o.created_at,
    ]);
    rowCount = rows.length;
    csv = [header, ...rows].map((r) => r.map(escapeCsv).join(",")).join("\n");
  } else {
    const [{ data: profiles }, { data: authUsersData }] = await Promise.all([
      admin
        .from("profiles")
        .select("id, full_name, phone, role, is_blocked, created_at")
        .order("created_at", { ascending: false }),
      admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    ]);

    const userMap = new Map<
      string,
      { email: string | null; lastSignIn: string | null }
    >();
    for (const u of authUsersData?.users ?? []) {
      userMap.set(u.id, {
        email: u.email ?? null,
        lastSignIn: u.last_sign_in_at ?? null,
      });
    }

    const header = [
      "Name",
      "Email",
      "Phone",
      "Role",
      "Blocked",
      "Signup Date",
      "Last Login",
    ];
    const rows = (profiles ?? []).map((p) => {
      const u = userMap.get(p.id as string);
      return [
        p.full_name ?? "",
        u?.email ?? "",
        p.phone ?? "",
        p.role,
        p.is_blocked ? "Yes" : "No",
        p.created_at,
        u?.lastSignIn ?? "",
      ];
    });
    rowCount = rows.length;
    csv = [header, ...rows].map((r) => r.map(escapeCsv).join(",")).join("\n");
  }

  await logAdminAction({
    actorId: auth.userId,
    actorEmail: auth.email,
    actorRole: auth.role,
    action: "export.csv",
    targetType: "export",
    targetId: type,
    details: { rowCount },
  });

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="vbala-${type}-${new Date()
        .toISOString()
        .slice(0, 10)}.csv"`,
    },
  });
}
