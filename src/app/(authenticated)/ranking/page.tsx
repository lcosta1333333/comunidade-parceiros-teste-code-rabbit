"use client";

import { CMSLabel } from "@/components/shared/cms-label";

import { useState, useEffect } from "react";
import { RankingList } from "@/features/ranking/components/ranking-list";
import { useRanking } from "@/features/ranking/hooks/use-ranking";
import { useAuth } from "@/providers/auth-provider";
import { supabase } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { AppContainer } from "@/components/shared/app-container";
import { RANK_LEVELS, getUserLevel, getNextLevel, getLevelProgress, getPointsToNextLevel } from "@/config/rank-levels";
import { useActiveCampaign, useCampaignRanking } from "@/features/campaigns/hooks";
import { CampaignDetailsModal } from "@/features/campaigns/components/campaign-details-modal";
import { 
  Infinity, 
  Trophy, 
  Lock, 
  FilePlus,
  MessageSquare,
  Heart,
  PlayCircle,
  Sparkles
} from "lucide-react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogTrigger,
  DialogFooter,
  DialogClose
} from "@/components/ui/dialog";

// Níveis importados de @/config/rank-levels (Fonte Única de Verdade)

const SCORING_RULES = [
  { label: "Criar Post", pts: 10, icon: FilePlus, color: "text-blue-500" },
  { label: "Comentar", pts: 5, icon: MessageSquare, color: "text-emerald-500" },
  { label: "Ganhar Like", pts: 1, icon: Heart, color: "text-rose-500" },
  { label: "Aula Concluída", pts: 15, icon: PlayCircle, color: "text-amber-500" },
  { label: "Curso Completo", pts: 100, icon: Trophy, color: "text-primary" },
];

export default function RankingPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'general' | 'campaign'>('general');
  const [isCampaignModalOpen, setIsCampaignModalOpen] = useState(false);
  
  // Ranking Geral (Lifetime)
  const { data: generalMembers = [], isLoading: isLoadingGeneral } = useRanking('total');
  
  // Campanha Ativa
  const { data: activeCampaign, isLoading: isLoadingCampaignInfo } = useActiveCampaign();
  const { data: campaignMembers = [], isLoading: isLoadingCampaignRanking } = useCampaignRanking(activeCampaign?.id);

  const [userTotalPoints, setUserTotalPoints] = useState(0);
  const [userAvatarUrl, setUserAvatarUrl] = useState<string | null>(null);
  const [userName, setUserName] = useState("");

  // Busca pontos + perfil do usuário atual para o cabeçalho
  useEffect(() => {
    let isMounted = true;
    if (!user?.id) return;

    async function fetchUserData() {
      try {
        if (!user?.id) return;
        const [{ data: stats }, { data: profile }] = await Promise.all([
          supabase.from('user_stats').select('total_points').eq('user_id', user!.id).maybeSingle(),
          supabase.from('profiles').select('name, avatar_url').eq('id', user!.id).maybeSingle(),
        ]);

        if (isMounted) {
          if (stats) setUserTotalPoints(stats.total_points || 0);
          
          const finalName = profile?.name || user?.email?.split('@')[0] || "Membro";
          setUserName(finalName);
          setUserAvatarUrl(profile?.avatar_url || null);
        }
      } catch (err) {
        console.error("Erro ao carregar perfil do ranking:", err);
      }
    }

    fetchUserData();

    // Inscrição em tempo real para pontos do usuário
    const channel = supabase
      .channel(`user-stats-${user.id}`)
      .on(
        'postgres_changes',
        { 
          event: 'UPDATE', 
          schema: 'public', 
          table: 'user_stats',
          filter: `user_id=eq.${user.id}`
        },
        (payload) => {
          if (isMounted && payload.new) {
            setUserTotalPoints(payload.new.total_points || 0);
          }
        }
      )
      .subscribe();

    return () => { 
      isMounted = false; 
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  // Lógica de cálculo de Nível (usando fonte centralizada)
  const currentLevelInfo = getUserLevel(userTotalPoints);
  const nextLevel = getNextLevel(userTotalPoints);
  const ptsToNext = getPointsToNextLevel(userTotalPoints);
  const progressPercent = Math.min(100, Math.max(0, getLevelProgress(userTotalPoints)));

  const tabs = [
    { id: 'general', label: 'Ranking Geral', icon: Infinity },
    { id: 'campaign', label: 'Ranking da campanha atual', icon: Trophy },
  ];

  return (
    <AppContainer className="flex flex-col gap-10 py-10">
      
      {/* HEADER CARD - EVOLUÇÃO PARA PLAYER PROFILE */}
      <div className="bg-card border border-border/40 rounded-2xl p-8 lg:p-10 shadow-sm flex flex-col gap-10">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-10">
          
          {/* USER INFO & XP BAR */}
          <div className="flex flex-col md:flex-row items-center gap-8 flex-1">
            <div className="relative">
              <div className="w-28 h-28 rounded-full bg-primary/5 border-[6px] border-card shadow-2xl flex items-center justify-center overflow-hidden">
                {userAvatarUrl ? (
                  <img 
                    src={userAvatarUrl} 
                    alt={userName} 
                    className="w-full h-full object-cover" 
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                      if (target.parentElement) {
                        const span = document.createElement('span');
                        span.className = "text-32 font-bold text-primary/40 leading-none";
                        span.textContent = (userName || user?.email || "U").charAt(0).toUpperCase();
                        target.parentElement.appendChild(span);
                      }
                    }}
                  />
                ) : (
                  <span className="text-32 font-bold text-primary/40 leading-none">
                    {(userName || user?.email || "U").charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
              <div className={cn(
                "absolute -bottom-1 -right-1 w-10 h-10 rounded-xl border-4 border-card flex items-center justify-center shadow-lg",
                currentLevelInfo.bg, 
                currentLevelInfo.color
              )}>
                <span className="text-14 font-bold">{currentLevelInfo.id}</span>
              </div>
            </div>
            
            <div className="flex flex-col flex-1 w-full gap-4 text-center md:text-left">
              <div className="space-y-1">
                <h1 className="text-28 font-bold text-foreground tracking-tight leading-none">
                  {userName || user?.email?.split('@')[0]}
                </h1>
              </div>

              <div className="space-y-3 w-full max-w-md">
                <div className="flex items-center justify-between text-12 font-bold tracking-tight text-muted-foreground/80">
                  <span className={currentLevelInfo.color}>{currentLevelInfo.label}</span>
                  {nextLevel ? (
                    <span>{userTotalPoints} / {nextLevel.min_pts} XP</span>
                  ) : (
                    <span>Nível Máximo Atingido</span>
                  )}
                </div>
                <div className="h-3 w-full bg-muted/40 rounded-full overflow-hidden shadow-inner">
                  <div 
                    className={cn("h-full transition-all duration-1000 shadow-lg rounded-full bg-primary")} 
                    style={{ width: `${progressPercent}%` }} 
                  />
                </div>
                {nextLevel && (
                  <p className="text-12 text-muted-foreground font-bold italic">
                    Faltam <span className="text-foreground">{ptsToNext} XP</span> para o próximo nível
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* LEVEL GRID (GRID MAIS COMPACTO E LIMPO) */}
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 lg:min-w-[420px]">
            {RANK_LEVELS.map((level) => {
              const isUnlocked = userTotalPoints >= level.min_pts;
              const isCurrent = currentLevelInfo.id === level.id;
              
              return (
                <div 
                  key={level.id} 
                  className={cn(
                    "flex items-center gap-3 p-3 rounded-xl border transition-all",
                    isCurrent ? "bg-card border-primary/20 shadow-md ring-2 ring-primary/5" : "border-border/10",
                    isUnlocked ? "opacity-100" : "opacity-40"
                  )}
                >
                  <div className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border transition-all",
                    isUnlocked ? `${level.bg} ${level.border} ${level.color}` : "bg-muted/10 border-border/50 text-muted-foreground"
                  )}>
                    {isUnlocked ? (
                      <span className="text-12 font-bold">{level.id}</span>
                    ) : (
                      <Lock className="w-3.5 h-3.5 opacity-40" />
                    )}
                  </div>
                  <div className="flex flex-col gap-0 min-w-0">
                    <span className={cn(
                      "text-12 font-bold leading-tight truncate",
                      isUnlocked ? "text-foreground" : "text-muted-foreground"
                    )}>
                      {level.label.split(' ')[0]}
                    </span>
                    <span className="text-10 font-bold text-muted-foreground/40 tracking-tighter">
                      {level.min_pts} XP
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* TABS & RULES REDESIGN */}
      <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-2 p-1.5 bg-muted/20 border border-border/30 rounded-xl w-full lg:w-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={cn(
                  "flex-1 lg:flex-none flex items-center justify-center gap-2 px-6 py-2 rounded-lg text-12 font-bold tracking-tight transition-all",
                  activeTab === tab.id 
                    ? "bg-white text-foreground shadow-sm ring-1 ring-black/5" 
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
        
        <Dialog>
          <DialogTrigger className="text-12 font-bold tracking-tight text-muted-foreground/60 hover:text-primary transition-colors inline-flex items-center gap-1.5 underline underline-offset-8 decoration-dotted">
            Regras de Pontuação
          </DialogTrigger>
          <DialogContent className="sm:max-w-2xl rounded-2xl">
            <DialogHeader>
              <DialogTitle className="text-24 font-bold">
                <CMSLabel id="ranking.dialog.title" fallback="Ranking & Gamificação" />
              </DialogTitle>
              <DialogDescription className="text-14 font-medium">
                <CMSLabel id="ranking.dialog.description" fallback="Sua autoridade na plataforma é medida pelo seu engajamento e aprendizado." />
              </DialogDescription>
            </DialogHeader>

              <div className="p-2 flex flex-col gap-10">
                <section className="flex flex-col gap-4">
                  <h4 className="text-11 font-bold tracking-tight text-primary"><CMSLabel id="ranking.dialog.how_title" fallback="Como pontuar?" /></h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {SCORING_RULES.map((rule) => {
                      const Icon = rule.icon;
                      return (
                        <div key={rule.label} className="bg-muted/30 p-4 rounded-xl border border-border/20 flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center bg-white shadow-sm", rule.color)}>
                              <Icon className="w-5 h-5" />
                            </div>
                            <span className="text-13 font-bold text-foreground">{rule.label}</span>
                          </div>
                          <span className={cn("text-14 font-bold", rule.color)}>+{rule.pts} XP</span>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="flex flex-col gap-4">
                  <h4 className="text-11 font-bold tracking-tight text-primary"><CMSLabel id="ranking.dialog.tiers_title" fallback="Tiers de Autoridade" /></h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {RANK_LEVELS.map((level) => (
                      <div key={level.id} className={cn("flex flex-col gap-1 p-3 rounded-xl border-l-4", level.bg, level.border)}>
                        <span className={cn("text-13 font-bold leading-tight", level.color)}>
                          {level.id}. {level.label}
                        </span>
                        <span className="text-12 text-muted-foreground/80 font-bold tracking-tight">
                          {level.min_pts} XP
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              <section className="flex flex-col gap-4">
                <h4 className="text-11 font-bold tracking-tight text-primary"><CMSLabel id="ranking.dialog.tiers_title" fallback="Tiers de Autoridade" /></h4>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {RANK_LEVELS.map((level) => (
                    <div key={level.id} className={cn("flex flex-col gap-1 p-3 rounded-xl border-l-4", level.bg, level.border)}>
                      <span className={cn("text-13 font-bold leading-tight", level.color)}>
                        {level.id}. {level.label}
                      </span>
                      <span className="text-12 text-muted-foreground/80 font-bold tracking-tight">
                        {level.min_pts} XP
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <DialogFooter className="mt-4">
              <Button className="w-full font-bold tracking-tight h-12 rounded-lg shadow-lg">
                <CMSLabel id="ranking.dialog.button" fallback="Entendi, valeu!" />
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      
      {activeTab === 'campaign' ? (
        !isLoadingCampaignInfo && !activeCampaign ? (
          <div className="flex flex-col items-center justify-center py-24 border-2 border-dashed rounded-[32px] bg-muted/10 gap-4 text-center">
            <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center text-muted-foreground/40">
              <Trophy className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h3 className="text-20 font-bold text-muted-foreground">Nenhuma campanha ativa</h3>
              <p className="text-14 text-muted-foreground/60 max-w-xs mx-auto">
                Fique atento aos comunicados para saber quando a próxima season competitiva começará!
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {activeCampaign && (
              <div className="flex flex-col md:flex-row items-center justify-between p-6 bg-primary/5 border border-primary/20 rounded-2xl gap-4">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 rounded-xl">
                    <Sparkles className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-18 font-bold text-foreground leading-tight">{activeCampaign.name}</h3>
                      {activeCampaign.status === 'finished' && (
                        <span className="px-2 py-0.5 bg-muted text-muted-foreground text-[10px] font-bold uppercase rounded-md border border-border">Encerrada</span>
                      )}
                    </div>
                    <p className="text-13 text-muted-foreground font-medium">
                      {activeCampaign.status === 'finished' 
                        ? "Esta campanha foi finalizada e o ranking está congelado." 
                        : "Esta campanha premia os usuários mais ativos!"}
                    </p>
                  </div>
                </div>
                <div className="px-4 py-2 bg-white rounded-xl border border-primary/10 shadow-sm flex flex-col items-center">
                   <span className="text-12 font-bold text-primary uppercase tracking-widest">XP da Campanha</span>
                   {activeCampaign.status === 'finished' && (
                     <span className="text-[9px] font-bold text-muted-foreground/60 uppercase tracking-tight leading-none mt-1">Resultado Final</span>
                   )}
                </div>
              </div>
            )}
            <RankingList 
              members={campaignMembers} 
              isLoading={isLoadingCampaignRanking || isLoadingCampaignInfo} 
              pointsLabel="XP CAMPANHA"
            />
          </div>
        )
      ) : (
        <RankingList 
          members={generalMembers} 
          isLoading={isLoadingGeneral} 
          pointsLabel="TOTAL XP"
        />
      )}
      
      {activeCampaign && (
        <CampaignDetailsModal 
          open={isCampaignModalOpen}
          onOpenChange={setIsCampaignModalOpen}
          campaign={activeCampaign}
        />
      )}
    </AppContainer>
  );
}
