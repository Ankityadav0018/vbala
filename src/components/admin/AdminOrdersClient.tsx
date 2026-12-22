"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { formatINR } from "@/lib/utils/format";
import type { Order, OrderStatus, PaymentStatus } from "@/types/domain";

const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
];

const PAYMENT_STATUSES: PaymentStatus[] = [
  "pending",
  "paid",
  "failed",
  "refunded",
];

export function AdminOrdersClient({
  initialOrders,
}: {
  initialOrders: Order[];
}) {
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function updateOrder(
    orderId: string,
    payload: {
      status: OrderStatus;
      payment_status: PaymentStatus;
      tracking_number: string;
      tracking_url: string;
    }
  ) {
    setSavingId(orderId);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: payload.status,
          payment_status: payload.payment_status,
          tracking_number: payload.tracking_number || null,
          tracking_url: payload.tracking_url || "",
        }),
      });
      const data = (await res.json()) as { order?: Order; error?: string };
      if (!res.ok || !data.order) {
        setMessage(data.error || "Update failed.");
        return;
      }
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? data.order! : o))
      );
      setMessage(`Updated ${data.order.order_number}`);
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="space-y-4">
      {message && (
        <p className="rounded-xl bg-beige/60 px-4 py-2 text-sm font-medium text-forest">
          {message}
        </p>
      )}

      {orders.length === 0 ? (
        <div className="rounded-3xl border border-brown/15 bg-white p-8 text-center text-ink/70">
          No orders yet.
        </div>
      ) : (
        orders.map((order) => (
          <OrderRowCard
            key={order.id}
            order={order}
            saving={savingId === order.id}
            onSave={(payload) => void updateOrder(order.id, payload)}
          />
        ))
      )}
    </div>
  );
}

function OrderRowCard({
  order,
  saving,
  onSave,
}: {
  order: Order;
  saving: boolean;
  onSave: (payload: {
    status: OrderStatus;
    payment_status: PaymentStatus;
    tracking_number: string;
    tracking_url: string;
  }) => void;
}) {
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>(
    order.payment_status
  );
  const [trackingNumber, setTrackingNumber] = useState(
    order.tracking_number ?? ""
  );
  const [trackingUrl, setTrackingUrl] = useState(order.tracking_url ?? "");

  return (
    <div className="rounded-2xl border border-brown/15 bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-heading text-xl text-ink">{order.order_number}</p>
          <p className="text-xs text-ink/70">
            {order.shipping_address.full_name} • {order.shipping_address.city},{" "}
            {order.shipping_address.pincode} •{" "}
            {order.payment_method.toUpperCase()}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="beige">{order.status.toUpperCase()}</Badge>
          <span className="font-bold text-forest">
            {formatINR(order.total_paise)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as OrderStatus)}
          aria-label="Order status"
          className="rounded-xl border border-brown/25 bg-cream/40 px-3 py-2"
        >
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              Status: {s}
            </option>
          ))}
        </select>

        <select
          value={paymentStatus}
          onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
          aria-label="Payment status"
          className="rounded-xl border border-brown/25 bg-cream/40 px-3 py-2"
        >
          {PAYMENT_STATUSES.map((ps) => (
            <option key={ps} value={ps}>
              Payment: {ps}
            </option>
          ))}
        </select>

        <input
          type="text"
          value={trackingNumber}
          onChange={(e) => setTrackingNumber(e.target.value)}
          placeholder="Tracking number"
          className="rounded-xl border border-brown/25 bg-cream/40 px-3 py-2"
        />

        <input
          type="url"
          value={trackingUrl}
          onChange={(e) => setTrackingUrl(e.target.value)}
          placeholder="Tracking URL (https://...)"
          className="rounded-xl border border-brown/25 bg-cream/40 px-3 py-2"
        />
      </div>

      <Button
        size="sm"
        variant="primary"
        disabled={saving}
        onClick={() =>
          onSave({
            status,
            payment_status: paymentStatus,
            tracking_number: trackingNumber,
            tracking_url: trackingUrl,
          })
        }
      >
        {saving ? "Saving..." : "Save & Notify Customer"}
      </Button>
    </div>
  );
}
