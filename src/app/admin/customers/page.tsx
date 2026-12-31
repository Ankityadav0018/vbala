import type { Metadata } from "next";
import {
  createAdminClient,
  isAdminClientConfigured,
} from "@/lib/supabase/admin";
import {
  AdminCustomersClient,
  type AdminCustomerRow,
} from "@/components/admin/AdminCustomersClient";

export const metadata: Metadata = {
  title: "Admin Customers",
};

export default async function AdminCustomersPage() {
  if (!isAdminClientConfigured()) {
    return (
      <div className="rounded-3xl border border-brown/15 bg-white p-8 text-sm text-ink/75">
        Configure Supabase keys in <code>.env.local</code> to view customers.
      </div>
    );
  }

  const admin = createAdminClient();

  const [{ data: profiles }, { data: orders }, { data: authUsersData }] =
    await Promise.all([
      admin
        .from("profiles")
        .select("id, full_name, phone, role, is_blocked, created_at")
        .order("created_at", { ascending: false }),
      admin.from("orders").select("user_id, total_paise, status"),
      admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    ]);

  const authMap = new Map<
    string,
    { email: string | null; lastSignIn: string | null }
  >();
  for (const u of authUsersData?.users ?? []) {
    authMap.set(u.id, {
      email: u.email ?? null,
      lastSignIn: u.last_sign_in_at ?? null,
    });
  }

  const statsByUser = new Map<string, { count: number; totalPaise: number }>();
  for (const o of orders ?? []) {
    if (o.status === "cancelled") continue;
    const uid = o.user_id as string;
    const curr = statsByUser.get(uid) ?? { count: 0, totalPaise: 0 };
    curr.count += 1;
    curr.totalPaise += (o.total_paise as number) ?? 0;
    statsByUser.set(uid, curr);
  }

  const rows: AdminCustomerRow[] = (profiles ?? []).map((p) => {
    const stat = statsByUser.get(p.id as string) ?? {
      count: 0,
      totalPaise: 0,
    };
    const authInfo = authMap.get(p.id as string);
    return {
      id: p.id as string,
      full_name: p.full_name as string | null,
      email: authInfo?.email ?? null,
      phone: p.phone as string | null,
      role: p.role as string,
      is_blocked: Boolean(p.is_blocked),
      created_at: p.created_at as string,
      last_sign_in_at: authInfo?.lastSignIn ?? null,
      order_count: stat.count,
      total_spend_paise: stat.totalPaise,
    };
  });

  return <AdminCustomersClient initialCustomers={rows} />;
}
