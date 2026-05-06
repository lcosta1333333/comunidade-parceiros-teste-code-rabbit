"use client";

import { RankingMember } from "../api/get-ranking";
import { useProfileModal } from "@/providers/profile-modal-provider";
import { cn } from "@/lib/utils";
import { Trophy, Medal, Star, ChevronRight } from "lucide-react";
import { useAuth } from "@/providers/auth-provider";

interface RankingListProps {
  members: RankingMember[];
  isLoading: boolean;
  pointsLabel?: string;
}

export function RankingList({ members, isLoading, pointsLabel = "TOTAL XP" }: RankingListProps) {
  const { openProfile } = useProfileModal();
  const { user } = useAuth();

  if (isLoading) {
    return (
      <div className="flex flex-col border border-border/40 rounded-xl overflow-hidden bg-card shadow-sm">
        {[...Array(8)].map((_, i) => (
          <div key={i} className="flex items-center justify-between px-6 py-5 border-b border-border/10 last:border-0 h-[80px]">
            <div className="flex items-center gap-6">
              <div className="w-12 h-6 bg-muted/20 animate-pulse rounded-md" />
              <div className="flex items-center gap-5">
                <div className="w-14 h-14 rounded-full bg-muted/20 animate-pulse" />
                <div className="flex flex-col gap-2">
                  <div className="w-24 h-4 bg-muted/20 animate-pulse rounded-md" />
                  <div className="w-16 h-3 bg-muted/20 animate-pulse rounded-md opacity-50" />
                </div>
              </div>
            </div>
            <div className="w-16 h-8 bg-muted/20 animate-pulse rounded-md" />
          </div>
        ))}
      </div>
    );
  }

  if (members.length === 0) {
    return (
      <div className="p-xl bg-muted/20 border border-dashed border-border/50 rounded-xl flex flex-col items-center justify-center text-center gap-xs min-h-[200px]">
        <Star className="w-8 h-8 text-muted-foreground opacity-40 mb-xs" />
        <p className="text-sm font-medium text-muted-foreground">
          Nenhuma pontuação registrada neste período.<br/>Comece a interagir para aparecer aqui!
        </p>
      </div>
    );
  }

  const getRankStyle = (index: number) => {
    switch(index) {
      case 0: return "text-amber-500 scale-125";
      case 1: return "text-slate-400 scale-110";
      case 2: return "text-amber-700/60 scale-105";
      default: return "text-muted-foreground/40";
    }
  };

  const getRankIcon = (index: number) => {
    switch(index) {
      case 0: return <Trophy className="w-6 h-6 fill-amber-500/10" />;
      case 1: return <Medal className="w-5 h-5 fill-slate-400/10" />;
      case 2: return <Medal className="w-5 h-5 fill-amber-700/10" />;
      default: return <span className="text-12 font-bold tracking-tight tabular-nums">{index + 1}</span>;
    }
  };

  return (
    <div className="flex flex-col border border-border/40 rounded-xl overflow-hidden bg-card shadow-sm">
      {members.map((member, index) => (
        <div 
          key={member.id}
          onClick={() => openProfile(member.id)}
          className={cn(
            "group flex items-center justify-between px-4 md:px-6 py-5 border-b border-border/10 last:border-0",
            "min-h-[80px] transition-all cursor-pointer hover:bg-muted/30 select-none",
            index === 0 && "bg-amber-500/[0.04]",
            index === 1 && "bg-slate-400/[0.02]",
            index === 2 && "bg-amber-700/[0.02]",
            member.id === user?.id && "bg-primary/[0.08] ring-inset ring-1 ring-primary/20"
          )}
        >
          <div className="flex items-center gap-6">
            {/* Rank Position */}
            <div className={cn(
              "w-12 flex items-center justify-center transition-transform group-hover:scale-110",
              getRankStyle(index)
            )}>
              {getRankIcon(index)}
            </div>

            {/* User Avatar & Info */}
            <div className="flex items-center gap-5">
              <div className="relative">
                <div className="w-14 h-14 rounded-full bg-muted overflow-hidden border-2 border-card shrink-0 shadow-lg ring-1 ring-border/20">
                  {member.avatarUrl ? (
                    <img src={member.avatarUrl} alt={member.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-sm font-bold text-muted-foreground bg-primary/5">
                      {(member.name || "Anônimo").substring(0, 2).toUpperCase()}
                    </div>
                  )}
                </div>
                {index < 3 && (
                   <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-white shadow-md flex items-center justify-center">
                      <Star className={cn("w-3 h-3 fill-current", getRankStyle(index))} />
                   </div>
                )}
              </div>
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="text-16 font-bold text-foreground group-hover:text-primary transition-colors leading-none tracking-tight truncate">
                  {member.name}
                </span>
                <span className="text-12 text-muted-foreground font-bold tracking-tight opacity-40">
                  {index === 0 ? "Mestre da Alcateia" : index === 1 ? "Vice-Líder" : index === 2 ? "Top 3 Ranking" : "Membro Ativo"}
                </span>
              </div>
            </div>
          </div>

          {/* Points Section */}
          <div className="flex items-center gap-2 pr-4">
            <div className="flex flex-col items-end">
              <span className="text-20 font-bold text-foreground tabular-nums leading-none tracking-tighter">
                {member.points.toLocaleString()}
              </span>
              <span className="text-10 font-bold tracking-widest text-muted-foreground/40">{pointsLabel}</span>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground/30 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>
      ))}
    </div>
  );
}
