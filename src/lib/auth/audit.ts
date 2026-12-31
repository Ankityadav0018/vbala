import { createAdminClient, isAdminClientConfigured } from "@/lib/supabase/admin";
import type { UserRole } from "@/types/domain";

export interface AuditLogInput {
  actorId: string | null;
  actorEmail?: string | null;
  actorRole?: UserRole | string | null;
  action: string;
  targetType?: string | null;
  targetId?: string | null;
  details?: Record<string, unknown>;
}

/**
 * Writes an immutable audit log entry to public.admin_audit_logs.
 */
export async function logAdminAction(input: AuditLogInput): Promise<void> {
  if (!isAdminClientConfigured()) return;

  try {
    const admin = createAdminClient();
    await admin.from("admin_audit_logs").insert({
      actor_id: input.actorId,
      actor_email: input.actorEmail ?? null,
      actor_role: input.actorRole ?? null,
      action: input.action,
      target_type: input.targetType ?? null,
      target_id: input.targetId ?? null,
      details: input.details ?? {},
    });
  } catch (err) {
    console.error("[Vbala Audit Log Error]", err);
  }
}
