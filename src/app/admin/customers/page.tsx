import type { Metadata } from "next";
import {
  createAdminClient,
  isAdminClientConfigured,
} from "@/lib/supabase/admin";
import { formatINR } from "@/lib/utils/format";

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

  const [{ data: profiles }, { data: orders }] = await Promise.all([
    admin
      .from("profiles")
      .select("id, full_name, phone, role, created_at")
      .order("created_at", { ascending: false }),
    admin.from("orders").select("user_id, total_paise, status"),
  ]);

  const statsByUser = new Map<string, { count: number; totalPaise: number }>();
  for (const o of orders ?? []) {
    if (o.status === "cancelled") continue;
    const uid = o.user_id as string;
    const curr = statsByUser.get(uid) ?? { count: 0, totalPaise: 0 };
    curr.count += 1;
    curr.totalPaise += (o.total_paise as number) ?? 0;
    statsByUser.set(uid, curr);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl text-ink">Customers</h1>
        <p className="text-sm text-ink/75 mt-1">
          Registered Vbala accounts and order summaries.
        </p>
      </div>

      <div className="rounded-3xl border border-brown/15 bg-white p-6 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-beige text-brown">
              <th className="py-2 pr-4">Name</th>
              <th className="py-2 pr-4">Phone</th>
              <th className="py-2 pr-4">Role</th>
              <th className="py-2 pr-4">Orders</th>
              <th className="py-2 pr-4">Total Spend</th>
              <th className="py-2">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-beige/60">
            {(profiles ?? []).map((p) => {
              const stat = statsByUser.get(p.id as string) ?? {
                count: 0,
                totalPaise: 0,
              };
              return (
                <tr key={p.id as string}>
                  <td className="py-3 pr-4 font-semibold text-ink">
                    {(p.full_name as string) || "—"}
                  </td>
                  <td className="py-3 pr-4 text-ink/80">
                    {(p.phone as string) || "—"}
                  </td>
                  <td className="py-3 pr-4 uppercase text-xs font-semibold text-brown">
                    {p.role as string}
                  </td>
                  <td className="py-3 pr-4">{stat.count}</td>
                  <td className="py-3 pr-4 font-semibold text-forest">
                    {formatINR(stat.totalPaise)}
                  </td>
                  <td className="py-3 text-ink/70">
                    {new Date(p.created_at as string).toLocaleDateString(
                      "en-IN"
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
