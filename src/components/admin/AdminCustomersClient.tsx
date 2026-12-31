"use client";

import { useState } from "react";
import { Download, Eye, KeyRound, ShieldBan, ShieldCheck, X } from "lucide-react";
import { formatINR } from "@/lib/utils/format";
import { Badge } from "@/components/ui/Badge";

export interface AdminCustomerRow {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  role: string;
  is_blocked: boolean;
  created_at: string;
  last_sign_in_at: string | null;
  order_count: number;
  total_spend_paise: number;
}

interface CustomerDetail {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  role: string;
  is_blocked: boolean;
  created_at: string;
  last_sign_in_at: string | null;
  addresses: Array<{
    id: string;
    full_name: string;
    line1: string;
    city: string;
    state: string;
    pincode: string;
    phone: string;
  }>;
  orders: Array<{
    id: string;
    order_number: string;
    status: string;
    payment_method: string;
    payment_status: string;
    total_paise: number;
    razorpay_order_id: string | null;
    razorpay_payment_id: string | null;
    created_at: string;
  }>;
  wishlists: Array<{
    id: string;
    products?: { name?: string } | null;
  }>;
  cartItems: Array<{
    id: string;
    quantity: number;
    products?: { name?: string } | null;
  }>;
  reviews: Array<{
    id: string;
    rating: number;
    comment: string | null;
    products?: { name?: string } | null;
  }>;
}

export function AdminCustomersClient({
  initialCustomers,
}: {
  initialCustomers: AdminCustomerRow[];
}) {
  const [customers, setCustomers] =
    useState<AdminCustomerRow[]>(initialCustomers);
  const [selected, setSelected] = useState<CustomerDetail | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleInspect(id: string) {
    setError(null);
    setLoadingId(id);
    try {
      const res = await fetch(`/api/admin/customers/${id}`);
      const data = (await res.json()) as {
        ok?: boolean;
        customer?: CustomerDetail;
        error?: string;
      };
      if (!res.ok || !data.customer) {
        setError(data.error || "Could not load customer details.");
        return;
      }
      setSelected(data.customer);
    } finally {
      setLoadingId(null);
    }
  }

  async function handleAction(
    id: string,
    action: "block" | "unblock" | "send_password_reset"
  ) {
    setError(null);
    setMessage(null);
    setLoadingId(id);
    try {
      const res = await fetch(`/api/admin/customers/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        is_blocked?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error || "Action failed.");
        return;
      }
      if (action === "send_password_reset") {
        setMessage(data.message || "Password reset link sent.");
      } else {
        setCustomers((prev) =>
          prev.map((c) =>
            c.id === id ? { ...c, is_blocked: Boolean(data.is_blocked) } : c
          )
        );
        setMessage(
          data.is_blocked ? "User blocked." : "User unblocked."
        );
      }
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-3xl text-ink">Customers &amp; Users</h1>
          <p className="text-sm text-ink/75 mt-1">
            View profiles, addresses, orders, wishlists, carts, reviews, and
            manage account access.
          </p>
        </div>
        <a
          href="/api/admin/export?type=customers"
          className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-forest/30 bg-white px-4 py-2 text-sm font-semibold text-forest hover:bg-beige/40 vbala-transition"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </a>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {error}
        </div>
      )}
      {message && (
        <div
          role="status"
          className="rounded-2xl border border-forest/25 bg-forest/10 px-4 py-3 text-sm text-forest"
        >
          {message}
        </div>
      )}

      <div className="rounded-3xl border border-brown/15 bg-white p-6 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-beige text-brown">
              <th className="py-2 pr-4">Name</th>
              <th className="py-2 pr-4">Email</th>
              <th className="py-2 pr-4">Phone</th>
              <th className="py-2 pr-4">Role</th>
              <th className="py-2 pr-4">Status</th>
              <th className="py-2 pr-4">Orders</th>
              <th className="py-2 pr-4">Spend</th>
              <th className="py-2 pr-4">Joined</th>
              <th className="py-2 pr-4">Last Login</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-beige/60">
            {customers.map((c) => (
              <tr key={c.id}>
                <td className="py-3 pr-4 font-semibold text-ink">
                  {c.full_name || "—"}
                </td>
                <td className="py-3 pr-4 text-ink/80">{c.email || "—"}</td>
                <td className="py-3 pr-4 text-ink/80">{c.phone || "—"}</td>
                <td className="py-3 pr-4 uppercase text-xs font-semibold text-brown">
                  {c.role}
                </td>
                <td className="py-3 pr-4">
                  <Badge variant={c.is_blocked ? "brown" : "forest"}>
                    {c.is_blocked ? "Blocked" : "Active"}
                  </Badge>
                </td>
                <td className="py-3 pr-4">{c.order_count}</td>
                <td className="py-3 pr-4 font-semibold text-forest">
                  {formatINR(c.total_spend_paise)}
                </td>
                <td className="py-3 pr-4 text-xs text-ink/70 whitespace-nowrap">
                  {new Date(c.created_at).toLocaleDateString("en-IN")}
                </td>
                <td className="py-3 pr-4 text-xs text-ink/70 whitespace-nowrap">
                  {c.last_sign_in_at
                    ? new Date(c.last_sign_in_at).toLocaleDateString("en-IN")
                    : "—"}
                </td>
                <td className="py-3 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={loadingId === c.id}
                    onClick={() => handleInspect(c.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-brown/25 px-2.5 py-1 text-xs font-medium text-ink hover:bg-beige/50 cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View
                  </button>
                  <button
                    type="button"
                    disabled={loadingId === c.id}
                    onClick={() => handleAction(c.id, "send_password_reset")}
                    className="inline-flex items-center gap-1 rounded-lg border border-brown/25 px-2.5 py-1 text-xs font-medium text-ink hover:bg-beige/50 cursor-pointer"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    Reset Link
                  </button>
                  <button
                    type="button"
                    disabled={loadingId === c.id}
                    onClick={() =>
                      handleAction(c.id, c.is_blocked ? "unblock" : "block")
                    }
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                      c.is_blocked
                        ? "border-forest/30 text-forest hover:bg-forest/10"
                        : "border-red-200 text-red-700 hover:bg-red-50"
                    }`}
                  >
                    {c.is_blocked ? (
                      <>
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Unblock
                      </>
                    ) : (
                      <>
                        <ShieldBan className="h-3.5 w-3.5" />
                        Block
                      </>
                    )}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 space-y-5 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-beige pb-4">
              <div>
                <h2 className="font-heading text-2xl text-ink">
                  {selected.full_name || "Customer"}
                </h2>
                <p className="text-xs text-ink/70">
                  {selected.email} • {selected.phone || "No phone"} • Role:{" "}
                  {selected.role}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setSelected(null)}
                className="rounded-full p-1.5 text-ink/60 hover:bg-beige/50 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <h3 className="font-semibold text-sm text-ink">
                Saved Addresses ({selected.addresses.length})
              </h3>
              {selected.addresses.length === 0 ? (
                <p className="text-ink/60">No saved addresses.</p>
              ) : (
                selected.addresses.map((a) => (
                  <div
                    key={a.id}
                    className="rounded-xl border border-beige p-3 text-ink/80"
                  >
                    {a.full_name} — {a.line1}, {a.city}, {a.state} {a.pincode} (
                    {a.phone})
                  </div>
                ))
              )}
            </div>

            <div className="space-y-2 text-xs">
              <h3 className="font-semibold text-sm text-ink">
                Order History ({selected.orders.length})
              </h3>
              {selected.orders.length === 0 ? (
                <p className="text-ink/60">No orders placed.</p>
              ) : (
                selected.orders.map((o) => (
                  <div
                    key={o.id}
                    className="rounded-xl border border-beige p-3 flex flex-wrap justify-between gap-2"
                  >
                    <span>
                      <strong>{o.order_number}</strong> • {o.status} •{" "}
                      {o.payment_method.toUpperCase()} ({o.payment_status})
                      {o.razorpay_payment_id && ` • ${o.razorpay_payment_id}`}
                    </span>
                    <span className="font-semibold text-forest">
                      {formatINR(o.total_paise)}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <h3 className="font-semibold text-sm text-ink mb-1">
                  Wishlist ({selected.wishlists.length})
                </h3>
                <ul className="space-y-1 text-ink/75">
                  {selected.wishlists.map((w) => (
                    <li key={w.id}>{w.products?.name || "Item"}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-sm text-ink mb-1">
                  Cart ({selected.cartItems.length})
                </h3>
                <ul className="space-y-1 text-ink/75">
                  {selected.cartItems.map((ci) => (
                    <li key={ci.id}>
                      {ci.products?.name || "Item"} × {ci.quantity}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-sm text-ink mb-1">
                  Reviews ({selected.reviews.length})
                </h3>
                <ul className="space-y-1 text-ink/75">
                  {selected.reviews.map((r) => (
                    <li key={r.id}>
                      {r.products?.name || "Product"}: {r.rating}★
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
