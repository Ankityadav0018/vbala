import type { Metadata } from "next";
import {
  createAdminClient,
  isAdminClientConfigured,
} from "@/lib/supabase/admin";
import {
  AdminEnquiriesClient,
  type EnquiryRow,
} from "@/components/admin/AdminEnquiriesClient";

export const metadata: Metadata = {
  title: "Admin Enquiries",
};

export default async function AdminEnquiriesPage() {
  if (!isAdminClientConfigured()) {
    return (
      <div className="rounded-3xl border border-brown/15 bg-white p-8 text-sm text-ink/75">
        Configure Supabase keys in <code>.env.local</code> to manage enquiries.
      </div>
    );
  }

  const admin = createAdminClient();
  const { data: enquiries } = await admin
    .from("enquiries")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl text-ink">
          Contact &amp; Bulk Enquiries
        </h1>
        <p className="text-sm text-ink/75 mt-1">
          Review and track customer support and bulk order requests.
        </p>
      </div>
      <AdminEnquiriesClient
        initialEnquiries={(enquiries ?? []) as EnquiryRow[]}
      />
    </div>
  );
}
