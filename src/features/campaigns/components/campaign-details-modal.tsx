"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";
import { 
  Dialog, 
  DialogContent, 
  DialogTitle 
} from "@/components/ui/dialog";
import { ActiveCampaign } from "@/app/(authenticated)/home/utils/home-logic";
import { 
  Trophy, 
  Calendar, 
  Target, 
  Award, 
  ShieldCheck, 
  Info,
  Lock,
  Sparkles,
  CheckCircle2,
  Clock,
  X
} from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { MissionSubmissionModal } from "./mission-submission-modal";
import { Mission } from "../types";

interface CampaignDetailsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  campaign?: ActiveCampaign | null;
}

export function CampaignDetailsModal({ open, onOpenChange, campaign }: CampaignDetailsModalProps) {
  const [selectedMission, setSelectedMission] = useState<Mission | null>(null);
  const [isSubmissionOpen, setIsSubmissionOpen] = useState(false);

  if (!campaign) return null;

  const activeMissions = campaign.missions.filter(m => m.status === 'active');
  const completedMissionsCount = activeMissions.filter(m => m.completed).length;
  const totalXP = activeMissions.reduce((acc, m) => acc + m.xp_reward, 0);
  const progressPercent = activeMissions.length > 0 
    ? Math.round((completedMissionsCount / activeMissions.length) * 100) 
    : 0;

  const handleCompleteMission = (mission: Mission) => {
    setSelectedMission(mission);
    setIsSubmissionOpen(true);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          showCloseButton={false}
          className="
            !max-w-[min(1120px,calc(100vw-32px))]
            max-h-[90vh]
            overflow-hidden
            rounded-[28px]
            !p-0
            !gap-0
            flex flex-col
            border-none
            bg-background
            shadow-2xl
          "
        >
          {/* ── Banner / Header ── */}
          <div className="relative w-full h-36 sm:h-40 bg-gradient-to-br from-primary via-primary/80 to-purple-600 shrink-0 m-0 p-0">
            {campaign.banner_url && (
              <img 
                src={campaign.banner_url} 
                alt={campaign.name}
                className="absolute inset-0 w-full h-full object-cover mix-blend-overlay opacity-40"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-background via-background/30 to-transparent" />
            
            {/* Custom Close Button */}
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-4 right-4 z-50 text-white/70 hover:text-white hover:bg-white/10 rounded-full"
              onClick={() => onOpenChange(false)}
            >
              <X className="w-5 h-5" />
            </Button>

            <div className="absolute bottom-5 left-6 sm:left-8 right-14 sm:right-16 flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-white text-[10px] font-black uppercase tracking-widest">
                  Campanha Ativa
                </div>
                {campaign.show_ranking && (
                  <div className="px-2.5 py-0.5 rounded-full bg-amber-400/20 backdrop-blur-md border border-amber-300/20 text-amber-100 text-[10px] font-black uppercase tracking-widest flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> Ranking Público
                  </div>
                )}
              </div>
              <DialogTitle className="!text-24 sm:!text-28 font-black tracking-tighter text-foreground leading-tight line-clamp-2">
                {campaign.name}
              </DialogTitle>
            </div>
          </div>

          {/* ── Body (scrollable) ── */}
          <div className="flex-1 overflow-y-auto min-h-0">
            <div className="px-6 sm:px-8 py-6 sm:py-8">

              {/* Quick stats bar — always visible */}
              <div className="flex flex-wrap items-center gap-3 sm:gap-4 mb-8 pb-6 border-b border-border/40">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-muted/50 border border-border/40">
                  <Calendar className="w-4 h-4 text-primary shrink-0" />
                  <span className="text-12 sm:text-13 font-bold text-foreground whitespace-nowrap">
                    {format(new Date(campaign.start_date), "dd/MM/yyyy")} — {format(new Date(campaign.end_date), "dd/MM/yyyy")}
                  </span>
                </div>
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-muted/50 border border-border/40">
                  <Award className="w-4 h-4 text-primary shrink-0" />
                  <span className="text-12 sm:text-13 font-bold text-foreground whitespace-nowrap">{totalXP} XP disponíveis</span>
                </div>
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-muted/50 border border-border/40">
                  <Target className="w-4 h-4 text-primary shrink-0" />
                  <span className="text-12 sm:text-13 font-bold text-foreground whitespace-nowrap">{activeMissions.length} missões</span>
                </div>
              </div>

              {/* Two-column layout: main + sidebar */}
              <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-8 lg:gap-10">

                {/* ── Main Column ── */}
                <div className="min-w-0 space-y-8">

                  {/* Descrição */}
                  {campaign.description && (
                    <div className="space-y-2">
                      <h4 className="text-12 font-black uppercase tracking-widest text-primary flex items-center gap-2">
                        <Info className="w-3.5 h-3.5" /> Sobre a Season
                      </h4>
                      <p className="text-14 sm:text-15 text-muted-foreground leading-relaxed">
                        {campaign.description}
                      </p>
                    </div>
                  )}

                  {/* Regras */}
                  {campaign.rules_text && (
                    <div className="p-5 sm:p-6 rounded-2xl bg-muted/30 border border-border/40 space-y-3">
                      <h4 className="text-12 font-black uppercase tracking-widest text-foreground flex items-center gap-2">
                        <ShieldCheck className="w-3.5 h-3.5 text-primary" /> Regras e Premiação
                      </h4>
                      <div className="text-13 sm:text-14 text-muted-foreground leading-relaxed whitespace-pre-wrap">
                        {campaign.rules_text}
                      </div>
                    </div>
                  )}

                  {/* ── Missões ── */}
                  <div className="space-y-4 scroll-mt-4">
                    <h4 className="text-12 font-black uppercase tracking-widest text-primary flex items-center gap-2">
                      <Target className="w-3.5 h-3.5" /> Missões da Campanha
                    </h4>

                    <div className="space-y-3">
                      {activeMissions.map((mission, idx) => {
                        const isCompleted = mission.completed;
                        const latestSub = mission.latest_submission;
                        const isPending = latestSub?.status === 'pending';
                        const isRejected = latestSub?.status === 'rejected';
                        const rejectionReason = isRejected ? (latestSub as any)?.rejection_reason : null;
                        
                        const attempts = mission.submissions_count || 0;
                        const maxAttempts = mission.allow_resubmission ? (mission.max_resubmissions || 3) : 1;
                        const limitReached = attempts >= maxAttempts;
                        
                        const disableSubmit = isCompleted || isPending || campaign.status === 'finished' || (isRejected && limitReached);
                        
                        return (
                          <div 
                            key={mission.id}
                            className="p-4 sm:p-5 rounded-2xl border border-border/50 bg-card hover:border-primary/20 transition-all flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6"
                          >
                            <div className="flex items-start gap-3 sm:gap-4 flex-1 min-w-0">
                              <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 text-primary font-black text-14">
                                {idx + 1}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-3 mb-1">
                                  <h5 className="font-bold text-15 sm:text-16 tracking-tight text-foreground leading-snug">
                                    {mission.title}
                                  </h5>
                                  <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary text-white text-11 font-black shrink-0">
                                    <Trophy className="w-3 h-3" /> {mission.xp_reward} XP
                                  </div>
                                </div>
                                <p className="text-13 text-muted-foreground line-clamp-2 leading-relaxed mb-2.5">
                                  {mission.description || "Complete esta tarefa para ganhar XP."}
                                </p>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-muted text-[10px] font-bold uppercase tracking-tight text-muted-foreground border border-border/40">
                                    {mission.proof_required ? "Exige Comprovação" : "Sem Comprovação"}
                                  </span>
                                  
                                  {/* Status dinâmico */}
                                  <span className={cn(
                                    "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-tight border",
                                    isCompleted ? "bg-green-500/10 text-green-600 border-green-500/20" :
                                    isPending ? "bg-blue-500/10 text-blue-600 border-blue-500/20" :
                                    isRejected ? "bg-red-500/10 text-red-600 border-red-500/20" :
                                    "bg-amber-500/10 text-amber-600 border-amber-500/20"
                                  )}>
                                    {isCompleted ? <CheckCircle2 className="w-3 h-3" /> : 
                                     isPending ? <Clock className="w-3 h-3" /> :
                                     isRejected ? <X className="w-3 h-3" /> :
                                     <Clock className="w-3 h-3" />}
                                    {isCompleted ? "Concluída" : 
                                     isPending ? "Em Análise" : 
                                     isRejected ? "Rejeitada" : "Pendente"}
                                  </span>

                                  {/* Limite de tentativas */}
                                  {(attempts > 0 || !mission.allow_resubmission) && !isCompleted && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-muted text-[10px] font-bold uppercase tracking-tight text-muted-foreground border border-border/40">
                                      {attempts}/{maxAttempts} tentativas
                                    </span>
                                  )}
                                </div>
                                
                                {/* Motivo de Rejeição */}
                                {isRejected && rejectionReason && (
                                  <div className="mt-3 p-3 rounded-xl bg-red-500/5 border border-red-500/10 text-12 text-red-600 leading-relaxed font-medium flex gap-2 items-start">
                                    <Info className="w-4 h-4 shrink-0 mt-0.5" />
                                    <span><strong>Motivo da rejeição:</strong> {rejectionReason}</span>
                                  </div>
                                )}
                              </div>
                            </div>

                            <Button
                              onClick={() => handleCompleteMission(mission)}
                              disabled={disableSubmit}
                              className={cn(
                                "w-full sm:w-auto h-11 px-6 rounded-xl font-bold text-13 gap-2",
                                isCompleted ? "bg-green-500/10 text-green-600 border-green-500/10 hover:bg-green-500/10" : 
                                isPending ? "bg-blue-500/10 text-blue-600 border-blue-500/10 hover:bg-blue-500/10" :
                                isRejected && limitReached ? "bg-muted text-muted-foreground hover:bg-muted" :
                                "!text-white shadow-lg shadow-primary/20"
                              )}
                              variant={(isCompleted || isPending || (isRejected && limitReached)) ? "outline" : "default"}
                            >
                              {isCompleted ? (
                                <><CheckCircle2 className="w-4 h-4" /> Concluída</>
                              ) : isPending ? (
                                "Em análise..."
                              ) : isRejected && limitReached ? (
                                "Bloqueada"
                              ) : isRejected ? (
                                "Tentar Novamente"
                              ) : (
                                "Concluir missão"
                              )}
                            </Button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* ── Sidebar ── */}
                <aside className="space-y-5 lg:sticky lg:top-0 self-start order-first lg:order-last">
                  {/* Progress card */}
                  <div className="p-5 sm:p-6 rounded-2xl bg-primary text-white shadow-lg shadow-primary/15 space-y-4">
                    <div className="space-y-1">
                      <span className="text-[10px] font-black uppercase tracking-widest opacity-70">Seu Progresso</span>
                      <div className="text-32 font-black leading-none">{progressPercent}%</div>
                    </div>
                    
                    <div className="h-2 w-full bg-white/20 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-white rounded-full transition-all duration-700" 
                        style={{ width: `${progressPercent}%` }} 
                      />
                    </div>
                    
                    <p className="text-12 font-medium opacity-80">
                      {completedMissionsCount} de {activeMissions.length} missões concluídas
                    </p>
                  </div>

                  {/* Ranking info */}
                  {campaign.show_ranking ? (
                    <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/10 space-y-1.5">
                      <div className="flex items-center gap-2 text-amber-600 font-black text-11 uppercase tracking-wider">
                        <Sparkles className="w-3.5 h-3.5" /> Ranking Aberto
                      </div>
                      <p className="text-11 text-amber-700/70 leading-relaxed font-medium">
                        XP desta season conta para o Ranking Público.
                      </p>
                    </div>
                  ) : (
                    <div className="p-4 rounded-2xl bg-muted/50 border border-border/40 space-y-1.5">
                      <div className="flex items-center gap-2 text-muted-foreground font-black text-11 uppercase tracking-wider">
                        <Lock className="w-3.5 h-3.5" /> Ranking Privado
                      </div>
                      <p className="text-11 text-muted-foreground leading-relaxed font-medium">
                        Season focada em evolução pessoal.
                      </p>
                    </div>
                  )}
                </aside>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {selectedMission && (
        <MissionSubmissionModal 
          mission={selectedMission}
          open={isSubmissionOpen}
          onOpenChange={setIsSubmissionOpen}
          onSuccess={() => {
            // Recarregar dados ou apenas fechar
            onOpenChange(false);
          }}
        />
      )}
    </>
  );
}
