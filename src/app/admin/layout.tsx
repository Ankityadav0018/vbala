import { Suspense, type ReactNode } from "react";
import { requireAdminPage } from "@/lib/auth/require-admin";
import { AdminSidebar } from "@/components/admin/AdminSidebar";

async function AdminGuard({ children }: { children: ReactNode }) {
  await requireAdminPage();
  return <>{children}</>;
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-cream overflow-x-hidden">
      <AdminSidebar />
      <main className="flex-1 min-w-0 p-4 sm:p-8 lg:p-10 max-w-[1200px] w-full overflow-x-hidden">
        <Suspense
          fallback={
            <div className="py-16 text-center text-ink/70">
              Verifying Vbala admin session...
            </div>
          }
        >
          <AdminGuard>{children}</AdminGuard>
        </Suspense>
      </main>
    </div>
  );
}
