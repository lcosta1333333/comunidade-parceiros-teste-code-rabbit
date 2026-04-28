"use client";

import { useEffect, useState } from "react";
import { getPendingReports, updateReportStatus, deleteReportedContent } from "../api/moderation-api";
import { ReportWithDetails } from "../types";
import { Button } from "@/components/ui/button";
import { Loader2, ShieldAlert, CheckCircle, Trash2, Eye } from "lucide-react";
import { cn } from "@/lib/utils";

export function AdminReportList() {
  const [reports, setReports] = useState<ReportWithDetails[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    fetchReports();
  }, []);

  async function fetchReports() {
    setIsLoading(true);
    try {
      const data = await getPendingReports();
      setReports(data);
    } catch (error) {
      console.error("Erro ao buscar denúncias:", error);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleIgnore(reportId: string) {
    setProcessingId(reportId);
    try {
      await updateReportStatus(reportId, "ignored");
      setReports(prev => prev.filter(r => r.id !== reportId));
    } catch (error) {
      alert("Erro ao processar ação.");
    } finally {
      setProcessingId(null);
    }
  }

  async function handleDelete(reportId: string, targetId: string, targetType: "post" | "comment") {
    if (!confirm(`Tem certeza que deseja DELETAR este ${targetType === 'post' ? 'post' : 'comentário'}? Esta ação é irreversível.`)) return;
    
    setProcessingId(reportId);
    try {
      await deleteReportedContent(targetId, targetType);
      await updateReportStatus(reportId, "resolved");
      setReports(prev => prev.filter(r => r.id !== reportId));
    } catch (error) {
      alert("Erro ao remover conteúdo.");
    } finally {
      setProcessingId(null);
    }
  }

  async function handleBan(reportId: string, authorId: string, authorName: string) {
    if (!confirm(`BANIR PERMANENTEMENTE o usuário ${authorName}? Ele perderá acesso a todas as interações da comunidade.`)) return;
    
    setProcessingId(reportId);
    try {
      // Importações dinâmicas seriam ideais, mas aqui usamos a API importada
      const { banUser } = await import("../api/moderation-api");
      await banUser(authorId);
      await updateReportStatus(reportId, "resolved");
      setReports(prev => prev.filter(r => r.id !== reportId));
      alert(`Usuário ${authorName} banido com sucesso.`);
    } catch (error) {
      alert("Erro ao banir usuário.");
    } finally {
      setProcessingId(null);
    }
  }

  async function handleSuspend(reportId: string, authorId: string, authorName: string) {
    if (!confirm(`SUSPENDER o usuário ${authorName} por 7 dias?`)) return;
    
    setProcessingId(reportId);
    try {
      const { suspendUser } = await import("../api/moderation-api");
      await suspendUser(authorId, 7);
      await updateReportStatus(reportId, "resolved");
      setReports(prev => prev.filter(r => r.id !== reportId));
      alert(`Usuário ${authorName} suspenso por 7 dias.`);
    } catch (error) {
      alert("Erro ao suspender usuário.");
    } finally {
      setProcessingId(null);
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-14 text-muted-foreground font-medium">Carregando denúncias...</p>
      </div>
    );
  }

  if (reports.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-8 bg-muted/20 border border-dashed border-border rounded-xl text-center gap-4">
        <div className="w-16 h-16 rounded-md bg-success/10 flex items-center justify-center">
          <CheckCircle className="w-8 h-8 text-success" />
        </div>
        <div>
          <h3 className="text-20 font-bold text-foreground">Tudo limpo!</h3>
          <p className="text-14 text-muted-foreground mt-1 max-w-xs">
            Não há denúncias pendentes de análise no momento.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-4 flex gap-3 items-start mb-2">
        <ShieldAlert className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
        <div className="flex flex-col gap-1">
          <span className="text-14 font-bold text-amber-800">Cuidado Moderação</span>
          <p className="text-12 text-amber-700/80 leading-relaxed">
            As ações de exclusão são permanentes e removem o conteúdo diretamente do banco de dados.
          </p>
        </div>
      </div>

      <div className="grid gap-4">
        {reports.map((report) => (
          <div 
            key={report.id} 
            className="group bg-card border border-border/60 hover:border-border rounded-xl p-5 transition-all shadow-sm"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-4 flex-1">
                <div className="w-10 h-10 rounded-full bg-muted overflow-hidden flex-shrink-0">
                  {report.reporter.avatar_url ? (
                    <img src={report.reporter.avatar_url} alt={report.reporter.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs font-bold text-muted-foreground">
                      {report.reporter.name.substring(0, 2)}
                    </div>
                  )}
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <span className="text-14 font-bold text-foreground">{report.reporter.name}</span>
                    <span className="text-12 px-2 py-0.5 bg-muted rounded-md text-muted-foreground font-medium">
                      Denunciou um {report.target_type === 'post' ? 'Post' : 'Comentário'}
                    </span>
                  </div>
                  <p className="text-14 text-foreground mt-2 bg-accent/30 p-3 rounded-lg border border-border/40 italic">
                    "{report.reason}"
                  </p>
                  <span className="text-12 text-muted-foreground mt-2">
                    ID do Alvo: <code className="bg-muted px-1 rounded">{report.target_id}</code> • {new Date(report.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 md:self-start">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => handleIgnore(report.id)}
                  disabled={processingId === report.id}
                  className="h-9 gap-2"
                >
                  <Eye className="w-4 h-4" />
                  Ignorar
                </Button>

                <div className="h-4 w-px bg-border/40 mx-1 hidden md:block" />

                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => handleSuspend(report.id, report.author_id, report.target_author?.name || "Usuário")}
                  disabled={processingId === report.id}
                  className="h-9 gap-2 text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                >
                  <ShieldAlert className="w-4 h-4" />
                  Suspender (7d)
                </Button>

                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => handleBan(report.id, report.author_id, report.target_author?.name || "Usuário")}
                  disabled={processingId === report.id}
                  className="h-9 gap-2 text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                  Banir Autor
                </Button>

                <Button 
                  variant="destructive" 
                  size="sm" 
                  onClick={() => handleDelete(report.id, report.target_id, report.target_type)}
                  disabled={processingId === report.id}
                  className="h-9 gap-2 font-bold bg-red-600"
                >
                  <CheckCircle className="w-4 h-4" />
                  Deletar Conteúdo
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
