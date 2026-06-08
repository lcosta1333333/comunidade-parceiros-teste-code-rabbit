export interface AuditLogEntry {
  action: string;
  target_type: string;
  target_id: string;
  performed_by: string;
  meta?: Record<string, unknown>;
}

/**
 * logAdminAction — registra uma ação administrativa na trilha de auditoria.
 * Chamada silenciosa: erros são logados no console mas não propagados.
 */
export async function logAdminAction(entry: AuditLogEntry): Promise<void> {
  try {
    const res = await fetch("/api/db-query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ queryName: "adminLogAction", args: [entry] })
    });

    if (!res.ok) {
      console.error("[AuditLog] Erro ao registrar ação:", await res.text());
    }
  } catch (err) {
    console.error("[AuditLog] Exceção ao registrar ação:", err);
  }
}
