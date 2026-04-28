"use client";

import { useFollowStatus, useFollowUser, useUnfollowUser } from "@/features/profiles/hooks/use-follow";
import { UserPlus, UserCheck, Loader2 } from "lucide-react";

interface FollowButtonProps {
  currentUserId: string | undefined;
  targetUserId: string;
}

export function FollowButton({ currentUserId, targetUserId }: FollowButtonProps) {
  // Always call hooks unconditionally (Rules of Hooks)
  const isOwnProfile = !currentUserId || currentUserId === targetUserId;

  const { data: isFollowing, isLoading: isStatusLoading } = useFollowStatus(
    isOwnProfile ? undefined : currentUserId,
    targetUserId
  );
  const followMutation = useFollowUser(targetUserId);
  const unfollowMutation = useUnfollowUser(targetUserId);

  // Don't render if viewing own profile or not authenticated
  if (isOwnProfile) return null;

  const isPending = followMutation.isPending || unfollowMutation.isPending;

  const handleClick = () => {
    if (isPending) return;
    if (isFollowing) {
      unfollowMutation.mutate();
    } else {
      followMutation.mutate();
    }
  };

  if (isStatusLoading) {
    return (
      <div className="px-xl py-s rounded-m border border-border/40 bg-muted/30 flex items-center gap-xs text-14 font-semibold text-muted-foreground">
        <Loader2 className="w-400 h-400 animate-spin" />
        Carregando...
      </div>
    );
  }

  return (
    <button
      onClick={handleClick}
      disabled={isPending}
      className={`
        flex items-center gap-xs px-xl py-s rounded-m border font-semibold text-14 transition-all duration-200
        outline-none focus-visible:ring-md ring-ring disabled:opacity-50 disabled:cursor-not-allowed
        ${isFollowing
          ? "bg-muted border-border/60 text-foreground hover:bg-destructive/10 hover:border-destructive/40 hover:text-destructive"
          : "bg-primary border-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
        }
      `}
    >
      {isPending ? (
        <Loader2 className="w-400 h-400 animate-spin" />
      ) : isFollowing ? (
        <UserCheck className="w-400 h-400" />
      ) : (
        <UserPlus className="w-400 h-400" />
      )}
      {isPending ? "Processando..." : isFollowing ? "Seguindo" : "Seguir"}
    </button>
  );
}
