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
  title: "Admin Enquiries & Subscribers",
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
  const [{ data: enquiries }, { data: subscribers }] = await Promise.all([
    admin
      .from("enquiries")
      .select("*")
      .order("created_at", { ascending: false }),
    admin
      .from("newsletter_subscribers")
      .select("id, email, created_at")
      .order("created_at", { ascending: false }),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-heading text-3xl text-ink">
          Contact, Bulk Enquiries &amp; Subscribers
        </h1>
        <p className="text-sm text-ink/75 mt-1">
          Review customer support requests, bulk enquiries, and newsletter
          subscribers.
        </p>
      </div>

      <AdminEnquiriesClient
        initialEnquiries={(enquiries ?? []) as EnquiryRow[]}
      />

      <section className="rounded-3xl border border-brown/15 bg-white p-6 space-y-4 overflow-x-auto">
        <h2 className="font-heading text-xl text-ink">
          Newsletter Subscribers ({(subscribers ?? []).length})
        </h2>
        {(subscribers ?? []).length === 0 ? (
          <p className="text-sm text-ink/70">No newsletter subscribers yet.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-beige text-brown">
                <th className="py-2 pr-4">Email</th>
                <th className="py-2">Subscribed On</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-beige/60">
              {(subscribers ?? []).map((sub) => (
                <tr key={sub.id as string}>
                  <td className="py-2.5 pr-4 font-medium text-ink">
                    {sub.email as string}
                  </td>
                  <td className="py-2.5 text-xs text-ink/70">
                    {new Date(sub.created_at as string).toLocaleDateString(
                      "en-IN"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
