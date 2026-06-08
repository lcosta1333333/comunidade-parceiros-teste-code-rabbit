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
  const res = await fetch("/api/db-query", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ queryName: "createReport", args: [data] })
  });
  if (!res.ok) throw new Error(await res.text());
  return true;
}

/**
 * Buscar denúncias pendentes (apenas para Admins)
 */
export async function getPendingReports(): Promise<ReportWithDetails[]> {
  const res = await fetch("/api/db-query", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ queryName: "adminGetPendingReports" })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

/**
 * Resolver ou ignorar uma denúncia
 */
export async function updateReportStatus(reportId: string, status: ReportStatus) {
  const res = await fetch("/api/db-query", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ queryName: "adminUpdateReportStatus", args: [reportId, status] })
  });
  if (!res.ok) throw new Error(await res.text());
  return true;
}

/**
 * Remover conteúdo denunciado (Admin action)
 */
export async function deleteReportedContent(targetId: string, targetType: ReportTargetType) {
  const res = await fetch("/api/db-query", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ queryName: "adminDeleteReportedContent", args: [targetId, targetType] })
  });
  if (!res.ok) throw new Error(await res.text());
  return true;
}

/**
 * Banir um usuário permanentemente
 */
export async function banUser(userId: string) {
  const res = await fetch("/api/db-query", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ queryName: "adminBanUser", args: [userId] })
  });
  if (!res.ok) throw new Error(await res.text());
  return true;
}

/**
 * Suspender um usuário por um período de dias
 */
export async function suspendUser(userId: string, days: number) {
  const res = await fetch("/api/db-query", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ queryName: "adminSuspendUser", args: [userId, days] })
  });
  if (!res.ok) throw new Error(await res.text());
  return true;
}

/**
 * Remover restrições de um usuário
 */
export async function unmoderateUser(userId: string) {
  const res = await fetch("/api/db-query", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ queryName: "adminUnmoderateUser", args: [userId] })
  });
  if (!res.ok) throw new Error(await res.text());
  return true;
}
