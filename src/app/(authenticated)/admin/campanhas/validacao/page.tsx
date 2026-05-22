"use client";

import { useState } from "react";
import { useAuth } from "@/providers/auth-provider";
import { useAdminAllPendingSubmissions, useAdminReviewSubmissionGlobal } from "@/features/campaigns/hooks";
import { Button } from "@/components/ui/button";
import {
  CheckCircle,
  XCircle,
  Eye,
  Clock,
  User,
  Trophy,
  AlertCircle,
  ExternalLink,
  MessageSquare,
  ArrowLeft
} from "lucide-react";
import Link from "next/link";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from "@/components/ui/dialog";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function MissionValidationPage() {
  const { user: admin } = useAuth();
  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } = useAdminAllPendingSubmissions();
  const { approve, reject, isProcessing } = useAdminReviewSubmissionGlobal();

  const submissions = data?.pages.flatMap(page => page.submissions) || [];

  const [selectedSubmission, setSelectedSubmission] = useState<any>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [showRejectDialog, setShowRejectDialog] = useState(false);

  const handleApprove = async (submissionId: string) => {
    if (!admin) return;
    if (confirm("Deseja aprovar esta submissão? O usuário receberá o XP correspondente.")) {
      await approve({ submissionId, reviewerId: admin.id });
      setSelectedSubmission(null);
    }
  };

  const handleReject = async () => {
    if (!admin || !selectedSubmission || !rejectionReason.trim()) return;
    await reject({
      submissionId: selectedSubmission.id,
      reviewerId: admin.id,
      reason: rejectionReason
    });
    setShowRejectDialog(false);
    setSelectedSubmission(null);
    setRejectionReason("");
  };

  return (
    <div className="flex flex-col gap-8 pb-20">
      <div className="flex flex-col gap-4">
        <Link href="/admin/cms/campanhas" className="inline-flex items-center gap-2 text-14 font-bold text-muted-foreground hover:text-foreground transition-colors w-fit bg-muted/50 hover:bg-muted px-3 py-1.5 rounded-lg">
          <ArrowLeft className="w-4 h-4" />
          Voltar para Campanhas
        </Link>

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b pb-8">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-600 shadow-inner">
            <CheckCircle className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-32 font-bold tracking-tight text-foreground">Validação de Missões</h1>
            <p className="text-16 text-muted-foreground font-medium">Revise e aprove as provas enviadas pelos membros.</p>
          </div>
        </div>
      </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
          <p className="text-muted-foreground font-medium">Carregando fila de espera...</p>
        </div>
      ) : !submissions || submissions.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-32 border-2 border-dashed rounded-3xl bg-muted/10">
          <Clock className="w-12 h-12 text-muted-foreground/30 mb-4" />
          <h3 className="text-20 font-bold text-muted-foreground">Tudo em dia!</h3>
          <p className="text-muted-foreground">Nenhuma submissão pendente de revisão no momento.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {submissions.map((sub) => (
            <div
              key={sub.id}
              className="group bg-card border rounded-3xl p-6 transition-all hover:border-primary/30 hover:shadow-xl hover:shadow-primary/5 flex flex-col md:flex-row items-start md:items-center gap-6"
            >
              {/* User Info */}
              <div className="flex items-center gap-4 min-w-[240px]">
                <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center overflow-hidden border-2 border-background shadow-sm">
                  {sub.user?.avatar_url ? (
                    <img src={sub.user.avatar_url} alt={sub.user?.name || 'User'} className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-6 h-6 text-muted-foreground" />
                  )}
                </div>
                <div className="flex flex-col">
                  <span className="font-bold text-foreground leading-tight">{sub.user?.name || 'Usuário Desconhecido'}</span>
                  <span className="text-12 text-muted-foreground flex items-center gap-1 mt-1">
                    <Clock className="w-3 h-3" />
                    {format(new Date(sub.submitted_at), "dd 'de' MMMM, HH:mm", { locale: ptBR })}
                  </span>
                </div>
              </div>

              {/* Mission Info */}
              <div className="flex-1 flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <span className="text-11 font-bold uppercase tracking-wider text-primary bg-primary/5 px-2 py-0.5 rounded">
                    {sub.mission?.campaign?.name || 'Campanha Deletada'}
                  </span>
                  <div className="flex items-center gap-1 text-amber-600 bg-amber-50 px-2 py-0.5 rounded text-11 font-bold">
                    <Trophy className="w-3 h-3" />
                    +{sub.mission?.xp_reward || 0} XP
                  </div>
                </div>
                <h3 className="text-16 font-bold text-foreground mt-1">{sub.mission?.title || 'Missão Desconhecida'}</h3>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-3 shrink-0 pt-4 md:pt-0 border-t md:border-t-0 w-full md:w-auto">
                <Button
                  variant="outline"
                  onClick={() => setSelectedSubmission(sub)}
                  className="flex-1 md:flex-none h-11 rounded-xl font-bold gap-2"
                >
                  <Eye className="w-4 h-4" />
                  Ver Prova
                </Button>
                <Button
                  onClick={() => handleApprove(sub.id)}
                  disabled={isProcessing}
                  className="flex-1 md:flex-none h-11 rounded-xl font-bold gap-2 shadow-lg shadow-primary/20"
                >
                  <CheckCircle className="w-4 h-4" />
                  Aprovar
                </Button>
              </div>
            </div>
          ))}
          
          {hasNextPage && (
            <div className="flex justify-center mt-6 pt-4">
              <Button 
                variant="outline" 
                onClick={() => fetchNextPage()} 
                disabled={isFetchingNextPage}
                className="font-bold rounded-xl h-11 px-8 border-primary/20 text-primary hover:bg-primary/5"
              >
                {isFetchingNextPage ? "Carregando..." : "Carregar Mais"}
              </Button>
            </div>
          )}
        </div>
      )}

      {/* MODAL DE REVISÃO */}
      <Dialog open={!!selectedSubmission} onOpenChange={(open) => !open && setSelectedSubmission(null)}>
        <DialogContent className="sm:max-w-2xl bg-white p-0 overflow-hidden text-foreground">
          {selectedSubmission && (
            <>
              <DialogHeader className="px-8 py-8 border-b bg-muted/5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2 text-primary font-black uppercase tracking-widest text-11">
                    <AlertCircle className="w-4 h-4" />
                    Revisão de Prova
                  </div>
                  <div className="text-12 font-bold text-muted-foreground">
                    Enviado em {format(new Date(selectedSubmission.submitted_at), "dd/MM/yyyy HH:mm")}
                  </div>
                </div>
                <DialogTitle className="text-24 font-bold leading-tight">
                  {selectedSubmission.mission.title}
                </DialogTitle>
                <div className="flex items-center gap-2 mt-2">
                   <div className="flex items-center gap-2 px-3 py-1 bg-white border rounded-full shadow-sm">
                      <div className="w-5 h-5 rounded-full overflow-hidden">
                         <img src={selectedSubmission.user.avatar_url || ""} alt={selectedSubmission.user.name || "Avatar do usuário"} className="w-full h-full object-cover" />
                      </div>
                      <span className="text-13 font-bold">{selectedSubmission.user.name}</span>
                   </div>
                   <div className="px-3 py-1 bg-amber-50 text-amber-700 border border-amber-100 rounded-full text-13 font-bold">
                      +{selectedSubmission.mission.xp_reward} XP em jogo
                   </div>
                </div>
              </DialogHeader>

              <div className="px-8 py-8 flex flex-col gap-6 max-h-[50vh] overflow-y-auto custom-scrollbar">
                <div className="space-y-2">
                  <h4 className="text-12 font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                    <MessageSquare className="w-3 h-3" /> Conteúdo da Prova
                  </h4>

                  <div className="p-6 rounded-2xl bg-muted/20 border border-border/50 text-foreground whitespace-pre-wrap leading-relaxed font-medium">
                    {selectedSubmission.proof_data?.text || "Nenhum texto enviado."}
                  </div>

                  {selectedSubmission.proof_data?.image_url && (
                    <div className="mt-4 rounded-2xl overflow-hidden border shadow-lg">
                       <img
                        src={selectedSubmission.proof_data.image_url}
                        className="w-full h-auto object-contain bg-black/5"
                        alt="Prova enviada"
                      />
                    </div>
                  )}

                  {selectedSubmission.proof_data?.url && (
                    <div className="mt-4">
                      <a
                        href={selectedSubmission.proof_data.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-center gap-3 p-4 rounded-xl border-2 border-primary/20 bg-primary/5 text-primary font-bold hover:bg-primary/10 transition-colors"
                      >
                        <ExternalLink className="w-5 h-5" />
                        Acessar Link Externo
                      </a>
                    </div>
                  )}
                </div>
              </div>

              <DialogFooter className="px-8 py-6 border-t bg-muted/5 gap-3">
                <Button
                  variant="outline"
                  onClick={() => setShowRejectDialog(true)}
                  className="font-bold border-destructive text-destructive hover:bg-destructive/5"
                  disabled={isProcessing}
                >
                  Rejeitar Submissão
                </Button>

                <div className="flex-1" />

                <Button
                  variant="outline"
                  onClick={() => setSelectedSubmission(null)}
                  className="font-bold"
                >
                  Fechar
                </Button>

                <Button
                  onClick={() => handleApprove(selectedSubmission.id)}
                  disabled={isProcessing}
                  className="font-bold px-8 shadow-lg shadow-primary/20"
                >
                  {isProcessing ? "Processando..." : "Aprovar Missão"}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* DIÁLOGO DE REJEIÇÃO */}
      <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <DialogContent className="sm:max-w-md bg-white text-foreground">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-500">
              <XCircle className="w-5 h-5" />
              Rejeitar Missão
            </DialogTitle>
          </DialogHeader>

          <div className="py-4 space-y-4">
            <p className="text-sm text-muted-foreground font-medium leading-relaxed">
              Explique ao usuário por que a prova foi rejeitada. Ele poderá reenviar se a missão permitir.
            </p>
            <div className="space-y-2">
              <label className="text-12 font-bold uppercase tracking-wider text-muted-foreground">Motivo</label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Ex: A imagem enviada está ilegível ou o link não funciona."
                className="w-full min-h-[100px] p-4 rounded-xl border border-input bg-white text-sm focus:ring-2 focus:ring-red-500/20 focus:border-red-500 outline-none transition-all resize-none font-medium"
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setShowRejectDialog(false)} className="font-bold">
              Voltar
            </Button>
            <Button
              variant="destructive"
              onClick={handleReject}
              disabled={!rejectionReason.trim() || isProcessing}
              className="font-bold"
            >
              Confirmar Rejeição
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
