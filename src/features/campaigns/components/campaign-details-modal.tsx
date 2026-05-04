"use client";

import React, { useRef } from "react";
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
  ArrowDown
} from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";

interface CampaignDetailsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  campaign?: ActiveCampaign | null;
}

export function CampaignDetailsModal({ open, onOpenChange, campaign }: CampaignDetailsModalProps) {
  const missionsRef = useRef<HTMLDivElement>(null);

  if (!campaign) return null;

  const activeMissions = campaign.missions.filter(m => m.status === 'active');
  const completedMissions = 0; // Placeholder até integração com submissions
  const totalXP = activeMissions.reduce((acc, m) => acc + m.xp_reward, 0);
  const progressPercent = activeMissions.length > 0 
    ? Math.round((completedMissions / activeMissions.length) * 100) 
    : 0;

  const proofLabel = (type: string | null) => {
    switch (type) {
      case 'image': return 'Imagem';
      case 'link': return 'Link';
      case 'text': return 'Texto';
      default: return 'Qualquer';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="
          !max-w-[min(1120px,calc(100vw-32px))]
          max-h-[90vh]
          overflow-hidden
          rounded-[28px]
          p-0
          flex flex-col
          border-none
          bg-background
          shadow-2xl
        "
      >
        {/* ── Banner / Header ── */}
        <div className="relative w-full h-36 sm:h-40 bg-gradient-to-br from-primary via-primary/80 to-purple-600 shrink-0">
          {campaign.banner_url && (
            <img 
              src={campaign.banner_url} 
              alt={campaign.name}
              className="absolute inset-0 w-full h-full object-cover mix-blend-overlay opacity-40"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/30 to-transparent" />
          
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
                <div ref={missionsRef} className="space-y-4 scroll-mt-4">
                  <h4 className="text-12 font-black uppercase tracking-widest text-primary flex items-center gap-2">
                    <Target className="w-3.5 h-3.5" /> Missões da Campanha
                  </h4>

                  <div className="space-y-3">
                    {activeMissions.map((mission, idx) => (
                      <div 
                        key={mission.id}
                        className="p-4 sm:p-5 rounded-2xl border border-border/50 bg-card hover:border-primary/20 transition-all"
                      >
                        {/* Top row: number + title + XP */}
                        <div className="flex items-start gap-3 sm:gap-4">
                          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 text-primary font-black text-14">
                            {idx + 1}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-3 mb-1">
                              <h5 className="font-bold text-15 sm:text-16 tracking-tight text-foreground leading-snug">
                                {mission.title}
                              </h5>
                              <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary text-primary-foreground text-11 font-black shrink-0">
                                <Trophy className="w-3 h-3" /> {mission.xp_reward} XP
                              </div>
                            </div>
                            <p className="text-13 text-muted-foreground line-clamp-2 leading-relaxed mb-2.5">
                              {mission.description || "Complete esta tarefa para ganhar XP."}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-muted text-[10px] font-bold uppercase tracking-tight text-muted-foreground border border-border/40">
                                {mission.proof_required ? "Exige Prova" : "Sem Prova"}
                              </span>
                              {mission.proof_required && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-primary/5 text-[10px] font-bold uppercase tracking-tight text-primary border border-primary/10">
                                  Tipo: {proofLabel(mission.proof_type)}
                                </span>
                              )}
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-500/10 text-[10px] font-bold uppercase tracking-tight text-amber-600 border border-amber-500/10">
                                Pendente
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* ── Sidebar ── */}
              <aside className="space-y-5 lg:sticky lg:top-0 self-start order-first lg:order-last">
                {/* Progress card */}
                <div className="p-5 sm:p-6 rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/15 space-y-4">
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
                    {completedMissions} de {activeMissions.length} missões concluídas
                  </p>

                  <Button 
                    type="button"
                    className="w-full h-11 !bg-white !text-primary hover:!bg-white/90 font-black rounded-xl text-13 border-0 gap-2 shadow-sm"
                    onClick={() => missionsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                  >
                    {progressPercent === 100 ? "Concluído! 🎉" : (<>Ver missões <ArrowDown className="w-3.5 h-3.5" /></>)}
                  </Button>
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
  );
}
