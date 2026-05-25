"use client";

import React from "react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter,
  DialogClose
} from "@/components/ui/dialog";
import { ActiveCampaign } from "../types";
import { 
  Trophy, 
  Calendar, 
  ShieldCheck, 
  Info,
  Sparkles,
  Target
} from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface CampaignRulesModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  campaign?: ActiveCampaign | null;
}

export function CampaignRulesModal({ open, onOpenChange, campaign }: CampaignRulesModalProps) {
  if (!campaign) return null;

  const activeMissions = campaign.missions?.filter(m => m.status === 'active') || [];
  const totalXP = activeMissions.reduce((acc, m) => acc + m.xp_reward, 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent 
        className="sm:max-w-2xl rounded-2xl max-h-[80vh] flex flex-col overflow-hidden !p-0"
      >
        {/* Banner/Header */}
        <div className="relative w-full h-36 bg-gradient-to-br from-primary via-primary/80 to-purple-600 shrink-0 flex items-end p-6 text-white">
          {campaign.banner_url && (
            <img 
              src={campaign.banner_url} 
              alt={campaign.name}
              className="absolute inset-0 w-full h-full object-cover mix-blend-overlay opacity-30"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
          
          <div className="relative z-10 space-y-1">
            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-sm text-white text-[10px] font-black uppercase tracking-widest">
              <Sparkles className="w-3 h-3" /> Regras da Campanha
            </div>
            <DialogTitle className="text-20 sm:text-24 font-black tracking-tight text-white leading-tight">
              {campaign.name}
            </DialogTitle>
          </div>
        </div>

        {/* Dynamic description & content */}
        <DialogHeader className="sr-only">
          <DialogTitle>{campaign.name}</DialogTitle>
          <DialogDescription>Regras e pontuações da campanha ativa.</DialogDescription>
        </DialogHeader>

        {/* Body (scrollable) */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6 custom-scrollbar bg-background">
          {/* Duração & XP Disponível */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 shrink-0">
            <div className="flex items-center gap-3 p-4 rounded-xl bg-muted/40 border border-border/20">
              <Calendar className="w-5 h-5 text-primary shrink-0" />
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Período da Season</span>
                <span className="text-13 font-bold text-foreground">
                  {format(new Date(campaign.start_date), "dd/MM/yyyy")} — {format(new Date(campaign.end_date), "dd/MM/yyyy")}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 rounded-xl bg-muted/40 border border-border/20">
              <Trophy className="w-5 h-5 text-primary shrink-0" />
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">XP em Disputa</span>
                <span className="text-13 font-bold text-foreground">{totalXP} XP Máximo</span>
              </div>
            </div>
          </div>

          {/* Sobre a Campanha */}
          {campaign.description && (
            <div className="space-y-2">
              <h4 className="text-11 font-bold tracking-tight text-primary uppercase flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5" /> Sobre a Campanha
              </h4>
              <p className="text-14 text-muted-foreground leading-relaxed">
                {campaign.description}
              </p>
            </div>
          )}

          {/* Regras Gerais e Premiação */}
          <div className="space-y-2">
            <h4 className="text-11 font-bold tracking-tight text-primary uppercase flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" /> Regras e Premiação
            </h4>
            <div className="p-4 rounded-xl bg-muted/20 border border-border/40">
              {campaign.rules_text ? (
                <div className="text-13 text-muted-foreground leading-relaxed prose prose-neutral dark:prose-invert max-w-none">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {campaign.rules_text}
                  </ReactMarkdown>
                </div>
              ) : (
                <p className="text-13 text-muted-foreground italic">
                  Nenhuma regra ou premiação adicional configurada para esta temporada. Conclua as missões ativas listadas abaixo para acumular XP no ranking.
                </p>
              )}
            </div>
          </div>

          {/* Missões Ativas */}
          {activeMissions.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-11 font-bold tracking-tight text-primary uppercase flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5" /> Missões & Recompensas
              </h4>
              <div className="flex flex-col gap-2">
                {activeMissions.map((mission, idx) => (
                  <div 
                    key={mission.id}
                    className="p-4 rounded-xl border border-border/50 bg-card flex items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 text-primary font-bold text-12">
                        {idx + 1}
                      </div>
                      <div className="min-w-0">
                        <h5 className="font-bold text-14 text-foreground leading-tight truncate">
                          {mission.title}
                        </h5>
                        <p className="text-12 text-muted-foreground line-clamp-1 mt-0.5">
                          {mission.description}
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 px-2.5 py-1 rounded-lg bg-primary/10 text-primary text-12 font-bold whitespace-nowrap">
                      +{mission.xp_reward} XP
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <DialogFooter className="mt-0 shrink-0">
          <DialogClose render={<Button className="w-full font-bold tracking-tight h-12 rounded-lg shadow-lg" />}>
            Entendi, valeu!
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
