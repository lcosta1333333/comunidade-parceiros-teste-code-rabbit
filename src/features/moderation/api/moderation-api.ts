import { supabase } from "@/lib/supabase/client";
import { ReportTargetType, ReportStatus, ReportWithDetails } from "../types";

/**
 * Criar uma nova denúncia de conteúdo
 */
export async function createReport(data: {
  target_id: string;
  target_type: ReportTargetType;
  reason: string;
  reporter_id: string;
}) {
  // Garantir que o perfil do denunciante existe antes de referenciá-lo
  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", data.reporter_id)
    .single();

  if (!profile) {
    // Cria um perfil básico se não existir (evita FK error)
    await supabase.from("profiles").insert({ id: data.reporter_id, name: "Membro" });
  }

  const { error } = await supabase
    .from("reports")
    .insert({
      target_id: data.target_id,
      target_type: data.target_type,
      reason: data.reason,
      reporter_id: data.reporter_id,
      status: "pending",
    });

  if (error) throw error;
  return true;
}

/**
 * Buscar denúncias pendentes (apenas para Admins)
 * Inclui join com o autor da denúncia
 */
export async function getPendingReports(): Promise<ReportWithDetails[]> {
  const { data, error } = await supabase
    .from("reports")
    .select(`
      *,
      reporter:profiles!reporter_id (
        name,
        avatar_url
      ),
      target_author:profiles!author_id (
        id,
        name,
        avatar_url
      )
    `)
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  if (error) throw error;
  
  // Tratar o retorno do join
  return (data as any[]).map((report: any) => ({
    ...report,
    reporter: Array.isArray(report.reporter) ? report.reporter[0] : report.reporter,
    target_author: Array.isArray(report.target_author) ? report.target_author[0] : report.target_author
  }));
}

/**
 * Resolver ou ignorar uma denúncia
 */
export async function updateReportStatus(reportId: string, status: ReportStatus) {
  const { error } = await supabase
    .from("reports")
    .update({ status })
    .eq("id", reportId);

  if (error) throw error;
  return true;
}

/**
 * Remover conteúdo denunciado (Admin action)
 */
export async function deleteReportedContent(targetId: string, targetType: ReportTargetType) {
  const table = targetType === "post" ? "posts" : "comments";
  
  const { error } = await supabase
    .from(table)
    .delete()
    .eq("id", targetId);

  if (error) throw error;
  return true;
}

/**
 * Banir um usuário permanentemente
 */
export async function banUser(userId: string) {
  const { error } = await supabase
    .from("profiles")
    .update({ is_banned: true })
    .eq("id", userId);

  if (error) throw error;
  return true;
}

/**
 * Suspender um usuário por um período de dias
 */
export async function suspendUser(userId: string, days: number) {
  const until = new Date();
  until.setDate(until.getDate() + days);

  const { error } = await supabase
    .from("profiles")
    .update({ suspended_until: until.toISOString() })
    .eq("id", userId);

  if (error) throw error;
  return true;
}

/**
 * Remover restrições de um usuário
 */
export async function unmoderateUser(userId: string) {
  const { error } = await supabase
    .from("profiles")
    .update({ 
      is_banned: false, 
      suspended_until: null 
    })
    .eq("id", userId);

  if (error) throw error;
  return true;
}
