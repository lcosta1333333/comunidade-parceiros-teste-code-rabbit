"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { 
  Play, 
  MessageCircle, 
  Heart, 
  ArrowRight, 
  BookOpen, 
  Check, 
  Trophy,
  Star,
  Sparkles
} from "lucide-react";
import type { Milestone, UserLevel, HomeJourneyConfig, ActiveCampaign, NextStepType } from "../utils/home-logic";
import { CMSLabel } from "@/components/shared/cms-label";
import { CampaignDetailsModal } from "@/features/campaigns/components/campaign-details-modal";
import Link from "next/link";
import Image from "next/image";
import { useToggleLike } from "@/features/posts/hooks/use-toggle-like";

interface HeroProps {
  userName: string;
  avatarUrl?: string; 
  xp?: number;
  level: UserLevel;
}

// --- HERO SECTION (GAMIFIED) ---
export const HeroSection: React.FC<HeroProps> = ({ 
  userName, 
  avatarUrl, 
  xp, 
  level 
}) => {
  const hasXP = xp !== undefined;
  const currentXPInLevel = hasXP ? xp - level.min_pts : 0;
  const levelRange = (level.next_pts || level.min_pts + 100) - level.min_pts;
  const progressPercent = hasXP ? Math.min(Math.round((currentXPInLevel / levelRange) * 100), 100) : 0;

  return (
    <section className="animate-in fade-in slide-in-from-top-4 duration-1000 ease-out">
      <div className="bg-card border border-border/40 rounded-3xl p-6 lg:p-8 shadow-sm flex flex-col md:flex-row items-center justify-between gap-8 relative overflow-hidden group">
        {/* Background Decoration */}
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-primary/5 rounded-full blur-3xl opacity-50 group-hover:bg-primary/10 transition-colors duration-700" />
        
        <div className="flex flex-col md:flex-row items-center gap-6 relative z-10 w-full md:w-auto">
          {/* Avatar com Badge de Nível */}
          <div className="relative">
            <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-background shadow-xl ring-1 ring-border/20 relative">
              {avatarUrl ? (
                <Image 
                  src={avatarUrl} 
                  alt={userName} 
                  fill
                  priority
                  sizes="96px"
                  className="object-cover"
                />
              ) : (
                <div className="w-full h-full bg-primary/5 text-primary text-28 font-black uppercase flex items-center justify-center">
                  {userName.charAt(0)}
                </div>
              )}
            </div>
            <div className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-white border-2 border-primary/20 flex items-center justify-center shadow-md">
              <span className="text-14 font-black text-primary">{level.id}</span>
            </div>
          </div>

          {/* Nome e Título */}
          <div className="flex flex-col items-center md:items-start gap-1">
            <h1 className="text-28 font-bold tracking-tight text-foreground leading-tight">
              <CMSLabel id="home.hero.greeting" fallback="Olá" />, {userName} 👋
            </h1>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200/50 shadow-sm">
                <Trophy className="w-3.5 h-3.5" />
                <span className="text-12 font-bold tracking-tight">Nível {level.id} | {level.label}</span>
              </div>
              {level.id >= 5 && (
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 shadow-sm">
                  <Star className="w-3.5 h-3.5 fill-current" />
                  <span className="text-12 font-bold tracking-tight">Expert</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Barra de XP de Próximo Nível (Premium) */}
        <div className="flex flex-col gap-3 w-full md:max-w-xs relative z-10">
          <div className="flex items-center justify-between">
            <span className="text-12 font-bold text-muted-foreground tracking-tight flex items-center gap-2">
              <CMSLabel id="hero.progress_label" fallback="Progresso do Nível" />
              <Sparkles className="w-3 h-3 text-amber-400" />
            </span>
            <span className="text-13 font-black text-foreground">
              {hasXP ? (
                <>{xp} <span className="text-muted-foreground font-medium">XP</span></>
              ) : (
                <span className="text-muted-foreground animate-pulse">---</span>
              )}
            </span>
          </div>
          
          <div className="h-3 w-full bg-muted rounded-full overflow-hidden shadow-inner border border-white/50">
            <div 
              className="h-full bg-primary rounded-full transition-all duration-1000 ease-out relative overflow-hidden" 
              style={{ width: `${progressPercent}%` }}
            >
              {/* Shine effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
            </div>
          </div>

          {level.next_pts && xp !== undefined && (
            <p className="text-11 font-medium text-muted-foreground text-center md:text-right">
              Faltam <span className="font-bold text-foreground">{level.next_pts - (xp ?? 0)}</span> XP para o nível {level.id + 1}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

// --- CONTINUE LEARNING ---
export function ContinueLearningSection({ 
  courseId,
  courseName, 
  lessonName, 
  moduleName,
  progress,
  currentLesson,
  totalLessons,
  isLoading 
}: { 
  courseId: string;
  courseName: string; 
  lessonName: string;
  moduleName?: string;
  progress?: number;
  currentLesson?: number;
  totalLessons?: number;
  isLoading?: boolean;
}) {
  if (isLoading) {
    return (
      <div className="h-64 w-full bg-muted animate-pulse rounded-2xl" />
    );
  }

  return (
    <section className="flex flex-col gap-3 group h-full">
      <h2 className="text-12 font-bold text-muted-foreground tracking-tight px-1">
        <CMSLabel id="home.section.continue" fallback="Continue de onde parou" />
      </h2>
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#6366f1]/20 via-[#8b5cf6]/20 to-[#d946ef]/20 p-4 border border-primary/10 shadow-md transition-all duration-300 hover:scale-[1.005] active:scale-[0.995] flex-1 min-h-[220px]">
        {/* Decorative background element */}
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-primary/5 rounded-full blur-3xl opacity-50" />
        
        <div className="relative z-10 flex flex-col justify-between h-full bg-card rounded-xl p-5 border shadow-sm">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-12 font-bold text-primary bg-primary/10 px-2 py-0.5 rounded tracking-tighter">
                {moduleName || "Módulo 1"}
              </span>
              <div className="flex items-center gap-1 text-12 font-medium text-muted-foreground">
                <span>{currentLesson || 0} / {totalLessons || 0}</span>
                <ArrowRight className="w-3 h-3" />
              </div>
            </div>
            
            <div className="flex flex-col gap-0.5">
              <span className="text-14 text-muted-foreground font-medium">{courseName}</span>
              <h3 className="text-20 font-bold text-foreground leading-tight">{lessonName}</h3>
            </div>
            
            <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden mt-1">
              <div className="h-full bg-primary transition-all duration-500" style={{ width: `${progress || 0}%` }} />
            </div>
          </div>
          
          <Link href={courseId ? `/cursos/${courseId}` : "#"} className="block mt-4">
            <Button 
              className="w-full h-12 gap-2 bg-primary hover:bg-primary/90 text-white font-bold transition-all"
              size="lg"
              disabled={!courseId}
            >
              <Play className="fill-current w-4 h-4 group-hover:scale-110 transition-transform" />
              Continuar assistindo
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}

// --- JOURNEY CARD ---
export function JourneyCard({ 
  progress,
  milestones,
  buttonText, 
  onClick,
  config,
  nextStepType,
  activeCampaign
}: { 
  progress?: number;
  milestones: Milestone[];
  buttonText: string;
  onClick?: () => void;
  config?: HomeJourneyConfig;
  nextStepType?: NextStepType;
  activeCampaign?: ActiveCampaign;
}) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const hasProgress = progress !== undefined;
  const isCompleted = progress === 100;

  const getNextStepHref = () => {
    if (config?.cta_link && config.cta_link !== '#') return config.cta_link;
    switch (nextStepType) {
      case 'COURSE': return '/cursos';
      case 'POST':
      case 'COMMENT':
      case 'JOURNEY':
      default:
        return '/comunidade';
    }
  };

  const buttonContent = (
    <Button 
      onClick={onClick}
      className={cn(
        "w-full h-12 font-black tracking-tight text-14 shadow-lg transition-all active:scale-[0.98] rounded-xl hover:translate-y-[-1px]",
        isCompleted 
          ? "bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white shadow-violet-500/20" 
          : "bg-primary hover:bg-primary/90 text-primary-foreground shadow-primary/20"
      )}
    >
      {isCompleted ? "Ir para a Arena (Feed)" : (config?.cta_label || buttonText)}
      <ArrowRight className="w-4 h-4 ml-2" />
    </Button>
  );

  return (
    <section className="flex flex-col gap-3 h-full">
      <h2 className="text-12 font-bold text-muted-foreground tracking-tight px-1 uppercase letter-spacing-widest">
        {isCompleted ? "Jornada Concluída" : (config?.badge_label || <CMSLabel id="home.section.journey" fallback="Sua jornada" />)}
      </h2>
      <div className={cn(
        "p-6 rounded-3xl border bg-card shadow-sm flex flex-col gap-5 justify-between flex-1 min-h-[280px] relative overflow-hidden group",
        isCompleted && "border-violet-500/30 shadow-[0_0_15px_rgba(124,58,237,0.05)]"
      )}>
        {/* Background Accent */}
        <div className={cn(
          "absolute top-0 right-0 -mr-8 -mt-8 w-32 h-32 rounded-full blur-2xl transition-colors",
          isCompleted 
            ? "bg-violet-500/10 group-hover:bg-violet-500/15" 
            : "bg-primary/5 group-hover:bg-primary/10"
        )} />

        <div className="flex flex-col gap-4 relative z-10">
          <div className="flex flex-col gap-1">
            <h3 className="text-20 font-black tracking-tighter text-foreground leading-tight">
              {isCompleted ? "Você dominou o início! 🎓" : (config?.title || "Pronto para evoluir?")}
            </h3>
            <p className="text-13 text-muted-foreground leading-relaxed">
              {isCompleted 
                ? "Sua jornada inicial está 100% concluída. Continue evoluindo e subindo no ranking interagindo com a comunidade!" 
                : (config?.description || "Complete as missões iniciais para subir de nível e desbloquear novas funcionalidades.")}
            </p>
          </div>

          {/* Progress bar */}
          <div className={cn(
            "flex flex-col gap-2 p-3 rounded-xl border",
            isCompleted ? "bg-violet-500/5 border-violet-500/20" : "bg-muted/30 border-border/40"
          )}>
            <div className="flex items-center justify-between">
              <span className={cn("text-12 font-bold", isCompleted ? "text-violet-600" : "text-foreground")}>
                {isCompleted ? "Jornada Concluída! 🎉" : (hasProgress ? `${progress}% concluído` : "Calculando jornada...")}
              </span>
              <Sparkles className={cn("w-3.5 h-3.5", isCompleted ? "text-violet-500 animate-bounce" : "text-amber-400 animate-pulse")} />
            </div>
            <div className="h-2 w-full bg-muted rounded-full overflow-hidden shadow-inner">
              <div 
                className={cn(
                  "h-full rounded-full transition-all duration-1000 ease-out relative",
                  isCompleted ? "bg-gradient-to-r from-violet-500 via-purple-500 to-indigo-500" : "bg-primary"
                )}
                style={{ width: `${progress}%` }} 
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
              </div>
            </div>
          </div>

          {/* Milestones checklist */}
          <div className="flex flex-col gap-2.5 px-1 mt-1">
            {isCompleted ? (
              <>
                <div className="flex items-center gap-3 py-0.5 rounded-lg transition-all hover:translate-x-1 duration-200">
                  <div className="w-5 h-5 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
                    <Sparkles className="w-3 h-3 text-amber-500 fill-current" />
                  </div>
                  <span className="text-13 leading-tight tracking-tight font-medium text-foreground">
                    Compartilhe sua maior vitória no Feed <span className="text-10 font-bold text-amber-600 bg-amber-500/10 px-1.5 py-0.5 rounded ml-1">+15 XP</span>
                  </span>
                </div>
                <div className="flex items-center gap-3 py-0.5 rounded-lg transition-all hover:translate-x-1 duration-200">
                  <div className="w-5 h-5 rounded-full bg-violet-500/10 border border-violet-500/20 flex items-center justify-center shrink-0">
                    <MessageCircle className="w-3 h-3 text-violet-500" />
                  </div>
                  <span className="text-13 leading-tight tracking-tight font-medium text-foreground">
                    Comente e tire dúvidas dos parceiros <span className="text-10 font-bold text-violet-600 bg-violet-500/10 px-1.5 py-0.5 rounded ml-1">+5 XP</span>
                  </span>
                </div>
              </>
            ) : (
              milestones.map((m, i) => (
                <div 
                  key={i} 
                  className={cn(
                    "flex items-center gap-3 py-1 rounded-lg transition-all",
                    m.isCurrent && "translate-x-1"
                  )}
                >
                  {m.completed ? (
                    <div className="w-5 h-5 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3 text-primary" strokeWidth={4} />
                    </div>
                  ) : (
                    <div className={cn(
                      "w-5 h-5 rounded-full border-2 shrink-0 flex items-center justify-center",
                      m.isCurrent ? "border-primary shadow-[0_0_8px_rgba(var(--primary),0.3)]" : "border-muted-foreground/30"
                    )}>
                      {m.isCurrent && <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />}
                    </div>
                  )}
                  <span className={cn(
                    "text-14 leading-tight tracking-tight",
                    m.completed && "text-muted-foreground/60 line-through font-medium",
                    m.isCurrent && "font-black text-foreground",
                    !m.completed && !m.isCurrent && "text-muted-foreground/70 font-medium"
                  )}>
                    {m.label}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
        
        <div className="relative z-10 pt-2">
          {onClick ? buttonContent : (
            <Link href={isCompleted ? "/comunidade" : getNextStepHref()} className="block w-full">
              {buttonContent}
            </Link>
          )}
        </div>
      </div>

      {activeCampaign && (
        <CampaignDetailsModal 
          open={isModalOpen}
          onOpenChange={setIsModalOpen}
          campaign={activeCampaign}
        />
      )}
    </section>
  );
}

// --- COMMUNITY HIGHLIGHTS ---
function HighlightItem({ post }: { post: any }) {
  const toggleLike = useToggleLike(post.id);

  return (
    <div className="relative">
      <Link
        key={post.id}
        href={`/comunidade?openPostId=${post.id}`}
        className="p-6 hover:bg-muted/30 transition-all cursor-pointer group"
      >
        <div className="flex gap-4">
          <div className="relative w-12 h-12 rounded-full overflow-hidden shrink-0 border-2 border-background shadow-md">
            {post.avatar ? (
              <Image 
                src={post.avatar} 
                alt={post.author} 
                fill 
                className="object-cover"
              />
            ) : (
              <div className="w-full h-full bg-primary/20 flex items-center justify-center">
                <span className="text-14 font-bold text-primary">
                  {post.author?.split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase()}
                </span>
              </div>
            )}
          </div>
          <div className="flex flex-col gap-1 flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <span className="text-13 font-bold text-foreground">{post.author}</span>
              <span className="text-11 font-medium text-muted-foreground/60">{post.time}</span>
            </div>
            <h4 className="text-17 font-bold text-foreground group-hover:text-primary transition-colors leading-tight tracking-tight line-clamp-2">
              {post.title}
            </h4>
            <div className="flex items-center gap-4 mt-2">
              <div className="flex items-center gap-1.5 text-muted-foreground text-12">
                <MessageCircle className="w-3.5 h-3.5" />
                <span>{post.comments}</span>
              </div>
              <button 
                className={cn(
                  "flex items-center gap-1.5 text-12 transition-all active:scale-90",
                  post.isLiked ? "text-red-500 font-bold" : "text-muted-foreground hover:text-red-400"
                )}
                aria-label={post.isLiked ? "Remover curtida" : "Curtir publicação"}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  toggleLike.mutate();
                }}
              >
                <Heart className={cn("w-3.5 h-3.5", post.isLiked && "fill-current")} />
                <span>{post.likesCount}</span>
              </button>
            </div>
          </div>
          <div className="flex items-center shrink-0">
            <ArrowRight className="w-4 h-4 text-muted-foreground/40 group-hover:text-primary group-hover:translate-x-1 transition-all" />
          </div>
        </div>
      </Link>
    </div>
  );
}

export function CommunityHighlightsSection({ posts }: { posts: any[] }) {
  const isFallback = posts?.length > 0 && posts.every((p: any) => p.isLatestFallback);

  return (
    <section className="flex flex-col gap-3 animate-in fade-in slide-in-from-bottom-2 duration-700 delay-100 h-full">
      <h2 className="text-12 font-bold text-muted-foreground tracking-tight px-1">
        {isFallback ? (
          <>
            <CMSLabel id="home.section.highlights" fallback="Últimas Publicações" />
            <span className="text-10 font-medium ml-2 text-muted-foreground/60">(sem destaques)</span>
          </>
        ) : (
          <CMSLabel id="home.section.highlights" fallback="Destaques da Comunidade" />
        )}
      </h2>
      <div className="flex flex-col divide-y divide-border border rounded-2xl bg-card shadow-sm overflow-hidden flex-1">
        {posts?.length > 0 ? (
          posts.map((post) => (
            <HighlightItem key={post.id} post={post} />
          ))
        ) : (
          <div className="p-8 text-center text-muted-foreground text-12">
            Nenhuma publicação no momento
          </div>
        )}
      </div>
    </section>
  );
}

// --- RECOMMENDATIONS (LIST STYLE) ---
export function RecommendationsSection({ courses }: { courses: any[] }) {
  return (
    <section className="flex flex-col gap-3 h-full">
      <div className="px-1">
        <h2 className="text-12 font-bold text-muted-foreground tracking-tight">
          <CMSLabel id="home.section.recommendations" fallback="Cursos recomendados para você" />
        </h2>
      </div>
      
      <div className="flex flex-col divide-y divide-border border rounded-2xl bg-card shadow-sm overflow-hidden flex-1">
        {courses.map((course) => (
          <Link 
            key={course.id}
            href={`/cursos/${course.id}`}
            className="p-6 hover:bg-muted/30 transition-all cursor-pointer group flex items-center gap-4"
          >
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 group-hover:bg-primary/20 transition-colors border border-primary/5 shadow-sm">
              <BookOpen className="w-6 h-6 text-primary" />
            </div>
            <div className="flex flex-col gap-1 flex-1 min-w-0">
              {course.type && (
                <span className="text-10 font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded w-fit tracking-tighter">
                  {course.type}
                </span>
              )}
              <h4 className="text-17 font-bold text-foreground group-hover:text-primary transition-colors leading-tight tracking-tight line-clamp-2">
                {course.title}
              </h4>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground/40 group-hover:text-primary group-hover:translate-x-1 transition-all" />
          </Link>
        ))}
      </div>
    </section>
  );
}
