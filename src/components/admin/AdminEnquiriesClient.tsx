"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";

export interface EnquiryRow {
  id: string;
  type: "contact" | "bulk";
  name: string;
  email: string;
  phone: string;
  company: string | null;
  quantity_estimate: string | null;
  message: string;
  status: "new" | "in_progress" | "resolved";
  created_at: string;
}

export function AdminEnquiriesClient({
  initialEnquiries,
}: {
  initialEnquiries: EnquiryRow[];
}) {
  const [enquiries, setEnquiries] = useState(initialEnquiries);

  async function updateStatus(
    id: string,
    status: "new" | "in_progress" | "resolved"
  ) {
    const res = await fetch(`/api/admin/enquiries/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setEnquiries((prev) =>
        prev.map((e) => (e.id === id ? { ...e, status } : e))
      );
    }
  }

  if (enquiries.length === 0) {
    return (
      <div className="rounded-3xl border border-brown/15 bg-white p-8 text-center text-ink/70">
        No contact or bulk enquiries yet.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {enquiries.map((enq) => (
        <div
          key={enq.id}
          className="rounded-2xl border border-brown/15 bg-white p-5 space-y-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge variant={enq.type === "bulk" ? "accent" : "beige"}>
                {enq.type.toUpperCase()}
              </Badge>
              <span className="font-semibold text-ink">{enq.name}</span>
              <span className="text-xs text-ink/70">
                ({enq.email} • {enq.phone})
              </span>
            </div>

            <select
              value={enq.status}
              onChange={(e) =>
                void updateStatus(
                  enq.id,
                  e.target.value as "new" | "in_progress" | "resolved"
                )
              }
              aria-label={`Status for ${enq.name}`}
              className="rounded-xl border border-brown/25 bg-cream/40 px-3 py-1.5 text-xs font-semibold"
            >
              <option value="new">New</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>

          {(enq.company || enq.quantity_estimate) && (
            <p className="text-xs text-brown font-medium">
              {enq.company ? `Org: ${enq.company}` : ""}{" "}
              {enq.quantity_estimate ? `• Qty: ${enq.quantity_estimate}` : ""}
            </p>
          )}
          <p className="text-sm text-ink/85">{enq.message}</p>
        </div>
      ))}
    </div>
  );
}
