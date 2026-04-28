"use client";

import { CheckCircle2, Circle, Rocket, Target, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { CMSLabel } from "@/components/shared/cms-label";

interface Milestone {
  id: string;
  label: string;
  completed: boolean;
  isCurrent: boolean;
}

interface OnboardingCardProps {
  milestones: Milestone[];
  onClick: () => void;
}

export function OnboardingCard({ milestones, onClick }: OnboardingCardProps) {
  return (
    <div className="bg-primary/5 border border-primary/20 rounded-2xl p-6 md:p-8 shadow-sm flex flex-col md:flex-row gap-8 items-center animate-in slide-in-from-top-4 duration-700">
      <div className="flex-1 space-y-4 text-center md:text-left">
        <div className="flex items-center justify-center md:justify-start gap-2 mb-2">
          <div className="p-2 bg-primary/10 rounded-lg">
            <Rocket className="w-5 h-5 text-primary" />
          </div>
          <span className="text-12 font-bold text-primary uppercase tracking-widest"><CMSLabel id="onboarding.badge" fallback="Guia de Início" /></span>
        </div>
        
        <h2 className="text-24 md:text-32 font-bold text-foreground tracking-tight leading-tight">
          <CMSLabel id="onboarding.title" fallback="Pronto para sua primeira conquista?" />
        </h2>
        <p className="text-16 text-muted-foreground max-w-lg mx-auto md:mx-0">
          <CMSLabel id="onboarding.description" fallback="Complete as missões iniciais para subir de nível e desbloquear novas funcionalidades na comunidade." />
        </p>
        
        <Button 
          size="lg" 
          onClick={onClick}
          className="mt-4 font-bold rounded-xl px-8 shadow-lg shadow-primary/20 hover:scale-105 transition-all"
        >
          <CMSLabel id="onboarding.cta" fallback="Ir para próxima missão" />
        </Button>
      </div>

      <div className="w-full md:w-80 bg-background/50 backdrop-blur-sm border border-border/40 rounded-2xl p-6 space-y-4">
        <h3 className="text-14 font-bold text-foreground mb-4 flex items-center gap-2">
          <Target className="w-4 h-4 text-primary" />
          <CMSLabel id="onboarding.missions_title" fallback="Missões Atuais" />
        </h3>
        
        <div className="space-y-3">
          {milestones.map((milestone) => (
            <div 
              key={milestone.id}
              className={cn(
                "flex items-center gap-3 p-3 rounded-xl border transition-all",
                milestone.completed 
                  ? "bg-success/5 border-success/20 opacity-60" 
                  : "bg-white border-border/60 shadow-sm",
                milestone.isCurrent && "border-primary/40 ring-2 ring-primary/5 ring-offset-0"
              )}
            >
              {milestone.completed ? (
                <CheckCircle2 className="w-5 h-5 text-success shrink-0" />
              ) : (
                <Circle className={cn("w-5 h-5 shrink-0", milestone.isCurrent ? "text-primary" : "text-muted-foreground/30")} />
              )}
              <span className={cn(
                "text-14 font-medium tracking-tight",
                milestone.completed ? "text-success line-through" : "text-foreground"
              )}>
                {milestone.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
