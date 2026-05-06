"use client";

import React, { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/providers/auth-provider";
import { campaignsApi } from "@/features/campaigns/api";
import { MissionSubmissionWithDetails, Mission } from "@/features/campaigns/types";
import { AdminHeader, AdminStateMessage } from "@/components/admin/admin-components";
import {
  ChevronLeft,
  CheckCircle2,
  XCircle,
  Clock,
  ImageIcon,
  LinkIcon,
  FileText,
  Loader2,
  Trophy,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { toast } from "sonner";

type StatusFilter = 'pending' | 'approved' | 'rejected';

function ProofViewer({ proofData }: { proofData: MissionSubmissionWithDetails['proof_data'] }) {
  if (!proofData) return <span className="text-12 text-muted-foreground italic">Sem prova anexada</span>;

  return (
    <div className="space-y-2">
      {proofData.text && (
        <div className="flex items-start gap-2">
          <FileText className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
          <p className="text-13 text-foreground leading-relaxed whitespace-pre-wrap">{proofData.text}</p>
        </div>
      )}
      {proofData.url && (
        <div className="flex items-center gap-2">
          <LinkIcon className="w-4 h-4 text-muted-foreground shrink-0" />
          <a
            href={proofData.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-13 text-primary underline underline-offset-2 hover:opacity-80 flex items-center gap-1 truncate"
          >
            {proofData.url}
            <ExternalLink className="w-3 h-3 shrink-0" />
          </a>
        </div>
      )}
      {proofData.image_url && (
        <div className="flex items-start gap-2">
          <ImageIcon className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
          <a href={proofData.image_url} target="_blank" rel="noopener noreferrer">
            <img
              src={proofData.image_url}
              alt="Prova"
              className="max-w-xs max-h-48 rounded-xl border border-border/40 object-cover hover:opacity-90 transition-opacity cursor-pointer"
            />
          </a>
        </div>
      )}
    </div>
  );
}

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: 'pending',  label: 'Pendentes' },
  { value: 'approved', label: 'Aprovadas' },
  { value: 'rejected', label: 'Rejeitadas' },
];

export default function CampaignSubmissionsPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const campaignId = params.id as string;
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('pending');
  const [missionFilter, setMissionFilter] = useState<string>('all');

  const { data: missions = [] } = useQuery<Mission[]>({
    queryKey: ['admin', 'campaign-missions', campaignId],
    queryFn: () => campaignsApi.adminGetMissions(campaignId),
    enabled: !!campaignId,
  });

  const { data: submissions = [], isLoading, error } = useQuery<MissionSubmissionWithDetails[]>({
    queryKey: ['admin', 'campaign-submissions', campaignId, statusFilter],
    queryFn: () => campaignsApi.adminGetSubmissionsForCampaign(campaignId, statusFilter),
    enabled: !!campaignId,
  });

  const approveMutation = useMutation({
    mutationFn: (submissionId: string) =>
      campaignsApi.adminApproveSubmission(submissionId, user!.id),
    onSuccess: (_, submissionId) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'campaign-submissions', campaignId] });
      const sub = submissions.find(s => s.id === submissionId);
      const xp = sub?.mission?.xp_reward ?? 0;
      const name = sub?.user?.name ?? 'usuário';
      toast.success(`${xp} XP concedido a ${name}!`);
    },
    onError: (err: Error) => {
      if (err.message === 'already_approved') {
        toast.error('Esta submissão já foi aprovada.');
      } else {
        toast.error('Erro ao aprovar. Tente novamente.');
      }
    },
  });

  const rejectMutation = useMutation({
    mutationFn: (submissionId: string) =>
      campaignsApi.adminRejectSubmission(submissionId, user!.id, "Rejeitado via CMS"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'campaign-submissions', campaignId] });
      toast.success('Submissão rejeitada.');
    },
    onError: () => {
      toast.error('Erro ao rejeitar. Tente novamente.');
    },
  });

  const filteredSubmissions = missionFilter === 'all'
    ? submissions
    : submissions.filter(s => s.mission_id === missionFilter);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">

        {/* Header */}
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5 text-muted-foreground"
            onClick={() => router.push(`/admin/cms/campanhas/${campaignId}/missoes`)}
          >
            <ChevronLeft className="w-4 h-4" /> Missões
          </Button>
        </div>

        <AdminHeader
          title="Envios de Prova"
          description="Revise e aprove (ou rejeite) as provas enviadas pelos usuários."
          icon={CheckCircle2}
        />

        {/* Filtros */}
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Tabs de status */}
          <div className="flex rounded-xl border border-border/50 overflow-hidden p-0.5 bg-muted/30">
            {STATUS_TABS.map(tab => (
              <button
                key={tab.value}
                onClick={() => setStatusFilter(tab.value)}
                className={cn(
                  "px-4 py-1.5 text-12 font-black rounded-lg transition-all",
                  statusFilter === tab.value
                    ? "bg-primary text-white shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Filtro por missão */}
          <select
            value={missionFilter}
            onChange={e => setMissionFilter(e.target.value)}
            className="h-9 rounded-xl border border-border/50 bg-background px-3 text-13 font-medium text-foreground focus:outline-none focus:ring-1 focus:ring-primary/30"
          >
            <option value="all">Todas as missões</option>
            {missions.map(m => (
              <option key={m.id} value={m.id}>{m.title}</option>
            ))}
          </select>
        </div>

        {/* Estado de carregamento / erro / vazio */}
        {isLoading && (
          <div className="flex justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-primary/30" />
          </div>
        )}
        {error && <AdminStateMessage type="error" message="Erro ao carregar submissões." />}
        {!isLoading && !error && filteredSubmissions.length === 0 && (
          <AdminStateMessage
            type="empty"
            message={`Nenhuma submissão ${statusFilter === 'pending' ? 'pendente' : statusFilter === 'approved' ? 'aprovada' : 'rejeitada'} para os filtros selecionados.`}
          />
        )}

        {/* Lista de submissões */}
        {!isLoading && filteredSubmissions.length > 0 && (
          <div className="space-y-4">
            {filteredSubmissions.map(submission => {
              const isProcessingApprove = approveMutation.isPending && approveMutation.variables === submission.id;
              const isProcessingReject  = rejectMutation.isPending  && rejectMutation.variables  === submission.id;

              return (
                <div
                  key={submission.id}
                  className={cn(
                    "p-5 rounded-2xl border transition-all",
                    submission.status === 'approved' && "border-green-500/30 bg-green-500/5",
                    submission.status === 'rejected' && "border-destructive/30 bg-destructive/5",
                    submission.status === 'pending'  && "border-amber-500/30 bg-amber-500/5"
                  )}
                >
                  {/* Top: usuário + missão + data */}
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <div className="flex items-center gap-3">
                      <Avatar className="w-10 h-10">
                        <AvatarImage src={submission.user?.avatar_url ?? undefined} />
                        <AvatarFallback className="text-12 font-black">
                          {submission.user?.name?.slice(0, 2).toUpperCase() ?? '??'}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-14 font-black text-foreground leading-tight">
                          {submission.user?.name ?? 'Usuário desconhecido'}
                        </p>
                        <p className="text-12 text-muted-foreground">
                          {submission.mission?.title}
                          {submission.mission?.xp_reward && (
                            <span className="ml-1.5 inline-flex items-center gap-0.5 text-primary font-bold">
                              <Trophy className="w-3 h-3" /> {submission.mission.xp_reward} XP
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Status badge + data */}
                    <div className="flex flex-col items-end gap-1 shrink-0 text-foreground">
                      <span className={cn(
                        "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-tight",
                        submission.status === 'pending'  && "bg-amber-500/10 text-amber-600 border border-amber-500/15",
                        submission.status === 'approved' && "bg-green-500/10 text-green-600 border border-green-500/15",
                        submission.status === 'rejected' && "bg-destructive/10 text-destructive border border-destructive/15",
                      )}>
                        {submission.status === 'pending'  && <Clock className="w-3 h-3" />}
                        {submission.status === 'approved' && <CheckCircle2 className="w-3 h-3" />}
                        {submission.status === 'rejected' && <XCircle className="w-3 h-3" />}
                        {submission.status === 'pending' ? 'Pendente' : submission.status === 'approved' ? 'Aprovada' : 'Rejeitada'}
                      </span>
                      <span className="text-11 text-muted-foreground">
                        {format(new Date(submission.submitted_at), "dd/MM/yyyy HH:mm")}
                      </span>
                    </div>
                  </div>

                  {/* Prova */}
                  <div className="mb-4 pl-13">
                    <ProofViewer proofData={submission.proof_data} />
                  </div>

                  {/* Ações (apenas para pending) */}
                  {submission.status === 'pending' && (
                    <div className="flex gap-2 justify-end pt-3 border-t border-border/30">
                      <Button
                        size="sm"
                        variant="destructive"
                        className="h-8 rounded-xl text-12 font-black gap-1.5"
                        onClick={() => rejectMutation.mutate(submission.id)}
                        disabled={isProcessingReject || isProcessingApprove}
                      >
                        {isProcessingReject
                          ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          : <XCircle className="w-3.5 h-3.5" />}
                        Rejeitar
                      </Button>
                      <Button
                        size="sm"
                        variant="default"
                        className="h-11 rounded-xl text-14 font-black px-6 gap-2 shrink-0 shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
                        onClick={() => approveMutation.mutate(submission.id)}
                        disabled={isProcessingApprove || isProcessingReject}
                      >
                        {isProcessingApprove
                          ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          : <CheckCircle2 className="w-3.5 h-3.5" />}
                        Aprovar
                      </Button>
                    </div>
                  )}

                  {/* Revisado por */}
                  {submission.reviewed_at && (
                    <p className="text-11 text-muted-foreground text-right pt-2">
                      Revisado em {format(new Date(submission.reviewed_at), "dd/MM/yyyy HH:mm")}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
