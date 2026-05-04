"use client";

import { useProfileModal } from "@/providers/profile-modal-provider";
import { useAuth } from "@/providers/auth-provider";
import { PostSummary } from "../types";
import { cn } from "@/lib/utils";
import { toggleLike } from "../api/toggle-like";
import { MessageSquare, ArrowRight, Heart, MoreVertical, Flag, Trash2, Play } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { VideoPlayer } from "@/features/courses/components/VideoPlayer";
import { 
  DropdownMenu, 
  DropdownMenuTrigger, 
  DropdownMenuContent, 
  DropdownMenuItem 
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ReportDialog } from "@/features/moderation/components/report-dialog";
import { deletePost } from "../api/delete-post";
import { useState } from "react";
import { toast } from "sonner";
import { formatTimeAgo } from "@/lib/utils/format-time-ago";

interface PostCardProps {
  post: PostSummary;
  onClick: () => void;
  className?: string;
}

function VideoPlayerWithPreview({ url }: { url: string }) {
  const [isLoaded, setIsLoaded] = useState(false);

  if (isLoaded) {
    return <VideoPlayer url={url} className="w-full h-full" />;
  }

  // Get thumbnail from YT/Vimeo if possible
  const getThumbnail = (videoUrl: string) => {
    const ytMatch = videoUrl.match(/^https?:\/\/(?:www\.)?(?:youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|\S*?[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
    if (ytMatch) return `https://img.youtube.com/vi/${ytMatch[1]}/maxresdefault.jpg`;
    
    // Vimeo/Direct don't have easy thumbnail URLs without API, so we use a fallback
    return null;
  };

  const thumbnail = getThumbnail(url);

  return (
    <div 
      className="relative w-full h-full cursor-pointer flex items-center justify-center bg-muted/20"
      onClick={() => setIsLoaded(true)}
    >
      {thumbnail ? (
        <img src={thumbnail} className="w-full h-full object-cover opacity-60 group-hover:opacity-80 transition-opacity" alt="Video preview" />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-black/40 to-black/80" />
      )}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center text-white shadow-2xl scale-90 group-hover:scale-100 transition-all duration-300">
          <Play className="w-8 h-8 fill-current ml-1" />
        </div>
      </div>
      <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between pointer-events-none">
        <span className="text-12 font-bold text-white/80 bg-black/40 backdrop-blur-md px-3 py-1 rounded-full border border-white/10">
          Clique para carregar vídeo
        </span>
      </div>
    </div>
  );
}


export function PostCard({ post, onClick, className }: PostCardProps) {
  const { openProfile } = useProfileModal();
  const { user, isAdmin } = useAuth();
  const queryClient = useQueryClient();
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [_isDeleting, setIsDeleting] = useState(false);

  const canDelete = user?.id === post.author.id || isAdmin;

  const handleDeleteClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Tem certeza que deseja deletar este post?")) return;
    setIsDeleting(true);
    try {
      await deletePost(post.id, post.imageUrl);
      toast.success("Post deletado com sucesso.");
      queryClient.invalidateQueries({ queryKey: ["posts"] });
    } catch {
      toast.error("Erro ao deletar post. Tente novamente.");
    } finally {
      setIsDeleting(false);
    }
  };

  const likeMutation = useMutation({
    mutationFn: () => {
      if (!user?.id) throw new Error("User not authenticated");
      return toggleLike(post.id, user.id);
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['posts'] });
      const previousPosts = queryClient.getQueryData<PostSummary[]>(['posts']);
      
      queryClient.setQueryData(['posts'], (old: PostSummary[] | undefined) => {
        return old?.map(p => p.id === post.id ? {
          ...p,
          isLiked: !p.isLiked,
          likesCount: p.isLiked ? p.likesCount - 1 : p.likesCount + 1
        } : p);
      });

      return { previousPosts };
    },
    onError: (err: any, variables: any, context: any) => {
      queryClient.setQueryData(['posts'], context?.previousPosts);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    }
  });

  const handleLikeClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) return;
    likeMutation.mutate(undefined);
  };

  const names = post.author.name.trim().split(" ");
  const initials = names.length > 1
    ? (names[0][0] + names[names.length - 1][0]).toUpperCase()
    : names[0].substring(0, 2).toUpperCase();

  const handleAuthorClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (post.author.id) openProfile(post.author.id);
  };

  const handleReportClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsReportModalOpen(true);
  };

  return (
    <>
      <article
        onClick={onClick}
        className={cn(
          "flex flex-col gap-s p-4 md:p-6 bg-card border border-border/40 rounded-xl shadow-sm overflow-hidden",
          "cursor-pointer transition-all duration-200 hover:border-primary/40 hover:shadow-md group",
          className
        )}
      >
        {/* Header Info (Author Meta) */}
        <header className="flex items-center justify-between w-full">
          <div className="flex items-center gap-s">
            <button
              onClick={handleAuthorClick}
              className="flex-shrink-0 w-8 h-8 bg-muted rounded-full flex flex-col items-center justify-center text-12 font-bold text-muted-foreground overflow-hidden border border-border/50 hover:opacity-80 transition-opacity"
            >
              {post.author.avatarUrl ? (
                <img src={post.author.avatarUrl} alt={post.author.name} className="w-full h-full object-cover" />
              ) : (
                <span>{initials}</span>
              )}
            </button>

            <div className="flex flex-col min-w-0">
              <button
                onClick={handleAuthorClick}
                className="text-13 font-bold text-foreground leading-none tracking-tight hover:underline text-left truncate"
              >
                {post.author.name}
              </button>
              <span className="text-11 font-medium text-muted-foreground mt-1 tracking-tight">{formatTimeAgo(post.createdAt)}</span>
            </div>
          </div>

          <div onClick={(e) => e.stopPropagation()}>
            <DropdownMenu>
              <DropdownMenuTrigger render={
                <Button variant="ghost" className="h-8 w-8 p-0 hover:bg-accent/80 rounded-full">
                  <MoreVertical className="w-4 h-4 text-muted-foreground/50" />
                  <span className="sr-only">Opções</span>
                </Button>
              } />
              <DropdownMenuContent align="end" className="w-40 rounded-xl">
              {canDelete && (
                <DropdownMenuItem onClick={handleDeleteClick} className="text-red-500 hover:bg-red-50 cursor-pointer font-bold gap-2">
                  <Trash2 className="w-4 h-4" />
                  Deletar
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={handleReportClick} className="text-amber-500 hover:bg-amber-50 cursor-pointer font-bold gap-2">
                <Flag className="w-4 h-4" />
                Denunciar
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          </div>
        </header>

        {/* Resumo do Feed */}
        <div className="flex flex-col gap-1 mt-1">
          <div className="flex items-start justify-between gap-sm min-w-0">
            <h2 className="text-16 md:text-18 font-bold text-foreground tracking-tight leading-snug group-hover:text-primary transition-colors break-words flex-1 min-w-0 line-clamp-2">
              {post.title}
            </h2>
            {post.commentCount === 0 && (
              <span className="shrink-0 inline-flex items-center gap-1 text-11 font-bold tracking-tight bg-amber-50 text-amber-600 border border-amber-200 rounded-md px-2 py-0.5 mt-1">
                Ajudar
              </span>
            )}
          </div>
          {post.subtitle && (
            <p className="text-13 md:text-14 font-medium text-muted-foreground/80 leading-snug break-words line-clamp-2">
              {post.subtitle}
            </p>
          )}

          {/* Lesson Context & Video Embed */}
          {post.lessonId && (
            <div 
              className="mt-4 flex flex-col gap-3 p-4 bg-muted/30 border border-border/40 rounded-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex flex-col min-w-0">
                  <span className="text-11 font-bold text-primary uppercase tracking-wider leading-none mb-1">Aula vinculada</span>
                  <h4 className="text-14 font-bold text-foreground truncate">{post.lessonTitle}</h4>
                  <p className="text-12 text-muted-foreground truncate">{post.courseTitle}</p>
                </div>
                <Button 
                  size="sm" 
                  variant="outline" 
                  className="shrink-0 h-8 gap-2 font-bold text-11 rounded-lg hover:bg-primary/5 hover:text-primary transition-all"
                  onClick={() => window.location.href = `/cursos/${post.courseId}/aulas/${post.lessonId}`}
                >
                  Assistir aula
                  <ArrowRight className="w-3 h-3" />
                </Button>
              </div>

              {post.videoUrl && (
                <div className="relative group aspect-video rounded-xl overflow-hidden bg-black ring-1 ring-white/10">
                   <VideoPlayerWithPreview url={post.videoUrl} />
                </div>
              )}
            </div>
          )}

          {post.imageUrl && !post.lessonId && (
            <div className="mt-3 relative w-full aspect-video rounded-xl overflow-hidden border border-border/40 bg-muted/30">
              <img 
                src={post.imageUrl} 
                alt={post.title} 
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                loading="lazy"
              />
            </div>
          )}
        </div>

        {/* Interações Bottom */}
        <footer className="pt-s border-t border-border/40 flex items-center justify-between mt-s">
          <div className="flex items-center gap-md">
            <button 
              onClick={handleLikeClick}
              className={cn(
                "flex items-center gap-xs px-2 py-1.5 -ml-2 rounded-lg text-12 font-semibold transition-all active:scale-90 hover:bg-red-50/50",
                post.isLiked ? "text-red-500" : "text-muted-foreground hover:text-red-400"
              )}
            >
              <Heart className={cn("w-5 h-5 md:w-4 md:h-4", post.isLiked && "fill-current")} />
              <span className="text-13 md:text-12">{post.likesCount}</span>
            </button>
            
            <div className="flex items-center gap-xs px-2 py-1.5 rounded-lg text-12 font-semibold text-muted-foreground hover:bg-muted/50 transition-all">
              <MessageSquare className="w-5 h-5 md:w-4 md:h-4" />
              <span className="text-13 md:text-12">{post.commentCount}</span>
            </div>
          </div>
          
          <div className="flex items-center gap-2xs px-2 py-1 text-14 font-bold text-primary md:opacity-0 md:translate-x-[-10px] md:group-hover:opacity-100 md:group-hover:translate-x-0 transition-all duration-300">
            Abrir discussão
            <ArrowRight className="w-4 h-4" />
          </div>
        </footer>
      </article>

      <ReportDialog
        isOpen={isReportModalOpen}
        onOpenChange={setIsReportModalOpen}
        targetId={post.id}
        targetType="post"
      />
    </>
  );
}
