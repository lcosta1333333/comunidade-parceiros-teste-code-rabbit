"use client";

import { X, User as UserIcon, MessageSquare, FileText } from "lucide-react";
import { useState } from "react";
import { useProfile } from "@/features/profiles/hooks/use-profile";
import { useUserPosts } from "@/features/profiles/hooks/use-user-posts";
import { useUserComments } from "@/features/profiles/hooks/use-user-comments";
import { useFollowers, useFollowing } from "@/features/profiles/hooks/use-follow";
import { useAuth } from "@/providers/auth-provider";
import { FollowButton } from "@/features/profiles/components/follow-button";
import { FollowersListModal } from "@/features/profiles/components/followers-list-modal";
import { formatTimeAgo } from "@/lib/utils/format-time-ago";

type Tab = "sobre" | "posts" | "comentarios";

// ——————————————————————————————
// HELPERS
// ——————————————————————————————
function getInitials(name: string): string {
  const parts = name.trim().split(" ");
  return parts.length > 1
    ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    : parts[0].substring(0, 2).toUpperCase();
}


// ——————————————————————————————
// SKELETON HEADER
// ——————————————————————————————
function ProfileHeaderSkeleton() {
  return (
    <div className="flex items-start gap-lg p-xl border-b border-border/40">
      <div className="w-[72px] h-[72px] rounded-full bg-muted/50 animate-pulse flex-shrink-0" />
      <div className="flex flex-col gap-sm flex-1 pt-xs">
        <div className="w-40 h-6 bg-muted/70 rounded-xs animate-pulse" />
        <div className="w-28 h-4 bg-muted/40 rounded-xs animate-pulse" />
        <div className="flex gap-md mt-xs">
          <div className="w-16 h-4 bg-muted/50 rounded-xs animate-pulse" />
          <div className="w-16 h-4 bg-muted/50 rounded-xs animate-pulse" />
        </div>
      </div>
    </div>
  );
}

// ——————————————————————————————
// SKELETON CONTENT
// ——————————————————————————————
function ContentSkeleton() {
  return (
    <div className="flex flex-col gap-md p-xl">
      {[1, 2, 3].map((i) => (
        <div key={i} className="flex flex-col gap-sm p-md border border-border/30 rounded-m">
          <div className="w-3/4 h-5 bg-muted/60 rounded-xs animate-pulse" />
          <div className="w-full h-4 bg-muted/40 rounded-xs animate-pulse" />
          <div className="w-1/4 h-3 bg-muted/30 rounded-xs animate-pulse" />
        </div>
      ))}
    </div>
  );
}

// ——————————————————————————————
// PROPS
// ——————————————————————————————
interface ProfileModalProps {
  profileId: string;
  onClose: () => void;
  onOpenPost: (postId: string) => void;
}

// ——————————————————————————————
// MAIN MODAL
// ——————————————————————————————
export function ProfileModal({ profileId, onClose, onOpenPost }: ProfileModalProps) {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>("sobre");
  const [followersModal, setFollowersModal] = useState<"followers" | "following" | null>(null);

  const { data: profile, isLoading: isProfileLoading } = useProfile(profileId);
  const { data: posts = [], isLoading: isPostsLoading } = useUserPosts(profileId);
  const { data: comments = [], isLoading: isCommentsLoading } = useUserComments(profileId);
  const { data: followers = [] } = useFollowers(profileId);
  const { data: following = [] } = useFollowing(profileId);

  const initials = profile ? getInitials(profile.name) : "??";

  const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: "sobre", label: "Sobre", icon: <UserIcon className="w-4 h-4 shrink-0" /> },
    { id: "posts", label: "Publicações", icon: <FileText className="w-4 h-4 shrink-0" /> },
    { id: "comentarios", label: "Comentários", icon: <MessageSquare className="w-4 h-4 shrink-0" /> },
  ];

  const handleOpenPost = (postId: string) => {
    onClose();
    // Small delay so the modal closes before panel opens
    setTimeout(() => onOpenPost(postId), 100);
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="modal-backdrop z-[60]"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="fixed z-[60] inset-x-0 bottom-0 md:inset-auto md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2 w-full md:w-[520px] md:max-h-[85vh] bg-background border border-border/40 rounded-t-2xl md:rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-md right-md z-10 p-xs hover:bg-muted/50 rounded-full transition-colors"
        >
          <X className="w-500 h-500 text-muted-foreground" />
        </button>

        {/* Header */}
        {isProfileLoading ? (
          <ProfileHeaderSkeleton />
        ) : (
          <div className="flex items-start gap-lg p-xl border-b border-border/40 flex-shrink-0">
            {/* Avatar */}
            <div className="w-[72px] h-[72px] rounded-full flex-shrink-0 border-2 border-background shadow overflow-hidden bg-primary/10 flex items-center justify-center">
              {profile?.avatarUrl ? (
                <img src={profile.avatarUrl} alt={profile.name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-24 font-bold text-primary">{initials}</span>
              )}
            </div>

            {/* Meta + Actions */}
            <div className="flex flex-col gap-xs flex-1 min-w-0 pt-xs pr-lg">
              <h2 className="text-20 font-bold text-foreground leading-tight truncate">
                {profile?.name || "Usuário"}
              </h2>
              <p className="text-12 text-muted-foreground">
                Membro desde{" "}
                {profile?.createdAt
                  ? new Date(profile.createdAt).toLocaleDateString("pt-BR", { month: "long", year: "numeric" })
                  : "-"}
              </p>

              {/* Counters */}
              <div className="flex items-center gap-lg mt-2xs">
                <button
                  onClick={() => setFollowersModal("followers")}
                  className="flex flex-col items-start hover:opacity-70 transition-opacity"
                >
                  <span className="text-16 font-bold text-foreground leading-none">{followers.length}</span>
                  <span className="text-12 font-medium text-muted-foreground">seguidores</span>
                </button>
                <button
                  onClick={() => setFollowersModal("following")}
                  className="flex flex-col items-start hover:opacity-70 transition-opacity"
                >
                  <span className="text-16 font-bold text-foreground leading-none">{following.length}</span>
                  <span className="text-12 font-medium text-muted-foreground">seguindo</span>
                </button>
                <div className="flex flex-col items-start">
                  <span className="text-16 font-bold text-foreground leading-none">{posts.length}</span>
                  <span className="text-12 font-medium text-muted-foreground">posts</span>
                </div>
              </div>

              {/* Follow Button */}
              <div className="mt-xs">
                <FollowButton currentUserId={user?.id} targetUserId={profileId} />
              </div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex border-b border-border/40 flex-shrink-0 overflow-x-auto">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2xs px-md py-s text-14 font-semibold whitespace-nowrap transition-all border-b-2 -mb-px flex-shrink-0
                ${activeTab === tab.id
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto">
          {/* === ABA: SOBRE === */}
          {activeTab === "sobre" && (
            <div className="p-xl flex flex-col gap-md">
              {isProfileLoading ? (
                <ContentSkeleton />
              ) : (
                <>
                  <div className="flex flex-col gap-xs p-lg bg-muted/30 rounded-l border border-border/30">
                    <span className="text-12 font-semibold text-muted-foreground uppercase tracking-wider">Nome</span>
                    <span className="text-16 font-semibold text-foreground">{profile?.name}</span>
                  </div>
                  <div className="flex flex-col gap-xs p-lg bg-muted/30 rounded-l border border-border/30">
                    <span className="text-12 font-semibold text-muted-foreground uppercase tracking-wider">Membro desde</span>
                    <span className="text-16 font-semibold text-foreground">
                      {profile?.createdAt
                        ? new Date(profile.createdAt).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" })
                        : "-"}
                    </span>
                  </div>
                </>
              )}
            </div>
          )}

          {/* === ABA: PUBLICAÇÕES === */}
          {activeTab === "posts" && (
            <div className="p-lg flex flex-col gap-sm">
              {isPostsLoading ? (
                <ContentSkeleton />
              ) : posts.length === 0 ? (
                <div className="py-3xl text-center flex flex-col items-center gap-md">
                  <FileText className="w-1100 h-1100 text-muted-foreground/30" />
                  <p className="text-14 text-muted-foreground">Ainda não há publicações.</p>
                </div>
              ) : (
                posts.map((post) => (
                  <button
                    key={post.id}
                    onClick={() => handleOpenPost(post.id)}
                    className="flex flex-col gap-xs p-md text-left border border-border/40 rounded-l bg-card hover:border-primary/40 hover:shadow-sm transition-all"
                  >
                    <span className="text-14 font-bold text-foreground leading-tight">{post.title}</span>
                    {post.subtitle && (
                      <span className="text-14 text-muted-foreground leading-snug line-clamp-2">{post.subtitle}</span>
                    )}
                    <span className="text-12 text-muted-foreground/60 flex items-center gap-2xs mt-2xs">
                      <MessageSquare className="w-300 h-300" />
                      {post.commentCount} comentário{post.commentCount !== 1 ? "s" : ""} · {formatTimeAgo(post.createdAt)}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}

          {/* === ABA: COMENTÁRIOS === */}
          {activeTab === "comentarios" && (
            <div className="p-lg flex flex-col gap-sm">
              {isCommentsLoading ? (
                <ContentSkeleton />
              ) : comments.length === 0 ? (
                <div className="py-3xl text-center flex flex-col items-center gap-md">
                  <MessageSquare className="w-1100 h-1100 text-muted-foreground/30" />
                  <p className="text-14 text-muted-foreground">Ainda não há comentários.</p>
                </div>
              ) : (
                comments.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => handleOpenPost(c.postId)}
                    className="flex flex-col gap-xs p-md text-left border border-border/40 rounded-l bg-card hover:border-primary/40 hover:shadow-sm transition-all"
                  >
                    <span className="text-12 font-semibold text-muted-foreground">Em: {c.postTitle}</span>
                    <p className="text-14 text-foreground/90 leading-relaxed line-clamp-3">{c.body}</p>
                    <span className="text-12 text-muted-foreground/60">{formatTimeAgo(c.createdAt)}</span>
                  </button>
                ))
              )}
            </div>
          )}


        </div>
      </div>

      {/* Followers / Following sub-modal */}
      {followersModal && (
        <FollowersListModal
          title={followersModal === "followers" ? "Seguidores" : "Seguindo"}
          users={followersModal === "followers" ? followers : following}
          onClose={() => setFollowersModal(null)}
        />
      )}
    </>
  );
}
