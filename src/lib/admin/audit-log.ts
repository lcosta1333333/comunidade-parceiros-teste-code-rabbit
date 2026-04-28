import { supabase } from "@/lib/supabase/client";

export interface AuditLogEntry {
  action: string;
  target_type: string;
  target_id: string;
  performed_by: string;
  meta?: Record<string, unknown>;
}

/**
 * logAdminAction — registra uma ação administrativa na trilha de auditoria.
 * Chamada silenciosa: erros são logados no console mas não propagados
 * para não bloquear o fluxo principal.
 */
export async function logAdminAction(entry: AuditLogEntry): Promise<void> {
  try {
    const { error } = await supabase.from("admin_audit_log").insert({
      action: entry.action,
      target_type: entry.target_type,
      target_id: entry.target_id,
      performed_by: entry.performed_by,
      meta: entry.meta ?? {},
    });

    if (error) {
      console.error("[AuditLog] Erro ao registrar ação:", error.message);
    }
  } catch (err) {
    console.error("[AuditLog] Exceção ao registrar ação:", err);
  }
}
