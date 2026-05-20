"use client";

import { useEffect, useState, useRef } from "react";
import {
  Heart, MessageSquare, Bookmark, MoreHorizontal,
  Maximize2, X, CheckCircle2, MessageSquarePlus, Flag, Edit2, Trash2, AlertCircle
} from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Dialog, DialogContent, DialogHeader, 
  DialogTitle, DialogClose 
} from "@/components/ui/dialog";
import { 
  DropdownMenu, 
  DropdownMenuTrigger, 
  DropdownMenuContent, 
  DropdownMenuItem 
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

import { PostDetail } from "../types";
import { usePostDetail } from "../hooks/use-post-detail";
import { useAuth } from "@/providers/auth-provider";
import { toggleLike } from "../api/toggle-like-v2";
import { deletePost } from "../api/delete-post";
import { PostDetailBody } from "./post-detail-body";
import { PostCommentItem } from "./post-comment-item";
import { PostCommentInput } from "./post-comment-input";
import { PostComposer } from "./post-composer";
import { ReportDialog } from "@/features/moderation/components/report-dialog";
import { formatTimeAgo } from "@/lib/utils/format-time-ago";

interface PostDetailPanelProps {
  postId: string | null;
  onClose: () => void;
}

export function PostDetailPanel({ postId, onClose }: PostDetailPanelProps) {
  const { user, isAdmin } = useAuth();
  const queryClient = useQueryClient();

  const [renderPost, setRenderPost] = useState<PostDetail | null>(null);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const prevCommentCountRef = useRef<number>(0);
  
  const { data: fetchedPost, isLoading, isError } = usePostDetail(postId);

  const likeMutation = useMutation({
    mutationFn: () => {
      if (!postId || !user?.id) throw new Error("Missing post or user");
      return toggleLike(postId, user.id);
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['post', postId, user?.id] });
      const previousPost = queryClient.getQueryData<PostDetail>(['post', postId, user?.id]);
      
      if (previousPost) {
        queryClient.setQueryData(['post', postId, user?.id], {
          ...previousPost,
          isLiked: !previousPost.isLiked,
          likesCount: previousPost.isLiked ? previousPost.likesCount - 1 : previousPost.likesCount + 1
        });
      }

      return { previousPost };
    },
    onError: (err, variables, context) => {
      queryClient.setQueryData(['post', postId, user?.id], context?.previousPost);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['post', postId, user?.id] });
      queryClient.invalidateQueries({ queryKey: ['posts', user?.id] });
    }
  });

  const handleDelete = async () => {
    if (!renderPost) return;
    if (!confirm("Tem certeza que deseja deletar este post?")) return;

    try {
      await deletePost(renderPost.id);
      toast.success("Post deletado com sucesso.");
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      queryClient.invalidateQueries({ queryKey: ["home", "popular-posts"] });
      onClose();
    } catch {
      toast.error("Erro ao deletar post.");
    }
  };

  const handleLikeClick = () => {
    if (!user || !postId) return;
    likeMutation.mutate();
  };

  useEffect(() => {
    const currentCount = renderPost?.comments.length || 0;
    // Só auto-scroll quando um novo comentário é adicionado (não no primeiro load)
    if (currentCount > 0 && currentCount > prevCommentCountRef.current && prevCommentCountRef.current > 0) {
      const timer = setTimeout(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 150);
      return () => clearTimeout(timer);
    }
    prevCommentCountRef.current = currentCount;
  }, [renderPost?.comments.length]);

  useEffect(() => {
    if (fetchedPost) {
      setRenderPost(fetchedPost);
    }
  }, [fetchedPost]);

  useEffect(() => {
    if (!postId) {
      setRenderPost(null);
    }
  }, [postId]);

  const userAvatar = user?.user_metadata?.avatar_url || "";
  const userName = user?.user_metadata?.full_name || user?.email || "Usuário";
  const userInitials = userName.substring(0, 2).toUpperCase();

  const canEdit = user?.id === renderPost?.author.id;
  const canDelete = user?.id === renderPost?.author.id || isAdmin;

  return (
    <Dialog open={!!postId} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-3xl p-0 flex flex-col max-h-[92vh] overflow-hidden border-none shadow-2xl rounded-3xl bg-card animate-in fade-in zoom-in-95 duration-200">
        
        {/* HEADER LIMPO (Estilo Planilha do Breno) */}
        <DialogHeader className="flex flex-row items-start justify-between px-8 pt-8 pb-1 space-y-0 relative z-10 bg-card border-none">
          <div className="flex-1">
            <DialogTitle className="text-28 font-bold tracking-tight text-foreground leading-tight max-w-[85%] break-words">
              {renderPost ? renderPost.title : "Carregando..."}
            </DialogTitle>
          </div>
          
          <div className="flex items-center gap-3 ml-4 shrink-0">
            <DropdownMenu>
              <DropdownMenuTrigger className="w-10 h-10 flex items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all">
                <MoreHorizontal className="w-5 h-5" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48 rounded-xl p-2 shadow-xl border-border/40">
                {canEdit && (
                  <DropdownMenuItem onClick={() => setIsEditModalOpen(true)} className="cursor-pointer font-bold gap-2 p-3 rounded-lg focus:bg-primary/5 focus:text-primary">
                    <Edit2 className="w-4 h-4" />
                    Editar publicação
                  </DropdownMenuItem>
                )}
                {canDelete && (
                  <DropdownMenuItem onClick={handleDelete} className="text-red-500 cursor-pointer font-bold gap-2 p-3 rounded-lg focus:bg-red-50 focus:text-red-600">
                    <Trash2 className="w-4 h-4" />
                    Deletar permanentemente
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={() => setIsReportModalOpen(true)} className="text-amber-500 cursor-pointer font-bold gap-2 p-3 rounded-lg focus:bg-amber-50 focus:text-amber-600">
                  <Flag className="w-4 h-4" />
                  Denunciar conteúdo
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <DialogClose className="w-10 h-10 flex items-center justify-center rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/5 transition-all">
              <X className="w-6 h-6" />
            </DialogClose>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-8 pb-6 flex flex-col custom-scrollbar scroll-smooth">
           {isLoading && !renderPost ? (
             <div className="flex-1 flex flex-col items-center justify-center gap-4 py-20 opacity-30">
               <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
               <p className="text-12 font-bold tracking-tight text-muted-foreground">Sincronizando publicação...</p>
             </div>
           ) : isError ? (
             <div className="flex-1 flex flex-col items-center justify-center gap-4 py-20">
               <div className="w-12 h-12 rounded-full bg-amber-500/10 flex items-center justify-center">
                 <AlertCircle className="w-6 h-6 text-amber-500" />
               </div>
               <div className="text-center">
                 <p className="text-16 font-bold text-foreground">Esta publicação não está disponível</p>
                 <p className="text-14 text-muted-foreground mt-1">Pode ter sido deletada ou arquivada pelo autor.</p>
               </div>
               <Button variant="outline" onClick={onClose} className="mt-4 font-bold">
                 Voltar para o Feed
               </Button>
             </div>
           ) : renderPost && (
             <>
               {/* INFORMAÇÕES DO AUTOR */}
               <div className="flex items-center gap-3.5 mt-2 mb-8">
                 <Avatar className="w-12 h-12 border border-border/40 shadow-sm ring-2 ring-background">
                   {renderPost.author.avatarUrl ? (
                     <AvatarImage src={renderPost.author.avatarUrl} alt={renderPost.author.name} className="object-cover" />
                   ) : (
                     <AvatarFallback className="bg-primary/5 text-primary text-14 font-bold">
                       {renderPost.author.name.substring(0, 2)}
                     </AvatarFallback>
                   )}
                 </Avatar>
                 <div className="flex flex-col gap-0.5">
                   <div className="flex items-center gap-2">
                     <span className="text-16 font-semibold text-foreground hover:text-primary transition-colors cursor-pointer tracking-tight">
                        {renderPost.author.name}
                     </span>
                     <span className="text-12 font-medium text-muted-foreground/40 ml-1">
                        {formatTimeAgo(renderPost.createdAt)}
                     </span>
                   </div>
                   {renderPost.subtitle && (
                     <span className="text-12 font-medium text-muted-foreground/50 tracking-tight">
                        {renderPost.subtitle}
                     </span>
                   )}
                 </div>
               </div>

               {/* CORPO DO POST */}
               <div className="flex-1">
                 <PostDetailBody post={renderPost} />
               </div>

               {/* BARRA DE INTERAÇÃO INTEGRADA */}
               <div className="mt-8 pt-6 border-t border-border/10 flex items-center justify-between">
                 <div className="flex items-center gap-5">
                   <button 
                    onClick={handleLikeClick}
                    className={cn(
                      "group flex items-center gap-2 transition-all active:scale-95",
                      renderPost.isLiked ? "text-red-500" : "text-muted-foreground hover:text-foreground"
                    )}
                   >
                     <div className={cn(
                        "w-10 h-10 rounded-full flex items-center justify-center transition-all",
                        renderPost.isLiked ? "bg-red-50" : "hover:bg-muted/50"
                     )}>
                        <Heart className={cn("w-6 h-6", renderPost.isLiked && "fill-current animate-in zoom-in duration-300")} />
                     </div>
                   </button>
                   
                   <button 
                     onClick={() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' })}
                     className="group flex items-center gap-2 transition-all active:scale-95 text-muted-foreground hover:text-foreground"
                   >
                      <div className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-muted/50 transition-all">
                        <MessageSquare className="w-6 h-6" />
                      </div>
                   </button>
                 </div>
                 
                 <div className="flex items-center gap-3 text-14 font-semibold text-muted-foreground/70">
                    <div className="flex -space-x-1.5 overflow-hidden">
                      {renderPost.likesCount > 0 && (
                        <div className="w-6 h-6 rounded-full border-2 border-background bg-muted flex items-center justify-center overflow-hidden shadow-sm">
                          {renderPost.author.avatarUrl && <img src={renderPost.author.avatarUrl} className="w-full h-full object-cover" />}
                        </div>
                      )}
                    </div>
                    <span>{renderPost.likesCount} {renderPost.likesCount === 1 ? 'curtida' : 'curtidas'}</span>
                    <span className="opacity-20">•</span>
                    <span>{renderPost.commentCount} {renderPost.commentCount === 1 ? 'comentário' : 'comentários'}</span>
                 </div>
               </div>

               {/* LISTAGEM DE COMENTÁRIOS */}
               <div className="mt-8 flex flex-col gap-6">
                 {renderPost.comments.length > 0 ? (
                   <div className="flex flex-col gap-4">
                     {renderPost.comments.map((comment: any) => (
                       <PostCommentItem key={comment.id} comment={comment} postId={renderPost.id} />
                     ))}
                   </div>
                 ) : (
                    <div className="py-12 border-2 border-dashed border-border/20 rounded-3xl flex flex-col items-center justify-center gap-3 text-center grayscale opacity-40">
                       <MessageSquarePlus className="w-10 h-10 text-muted-foreground" />
                       <p className="text-14 font-bold text-muted-foreground">Inicie uma conversa sobre este post.</p>
                    </div>
                 )}
                 <div ref={bottomRef} className="h-4" />
               </div>
             </>
           )}
        </div>

        {/* FOOTER - BARRA DE COMENTÁRIO FIXA (Efeito Glassmorphism Premium) */}
        <div className="px-8 py-6 border-t border-border/10 bg-card/95 backdrop-blur-xl relative z-10 shadow-[0_-10px_40px_-20px_rgba(0,0,0,0.1)]">
          {renderPost && <PostCommentInput postId={renderPost.id} />}
        </div>
      </DialogContent>

      {renderPost && (
        <>
          <ReportDialog
            isOpen={isReportModalOpen}
            onOpenChange={setIsReportModalOpen}
            targetId={renderPost.id}
            targetType="post"
          />

          {canEdit && (
            <PostComposer
              isOpen={isEditModalOpen}
              onClose={() => setIsEditModalOpen(false)}
              postIdToEdit={renderPost.id}
              defaultTitle={renderPost.title}
              defaultSubtitle={renderPost.subtitle}
              defaultBody={renderPost.body}
              courseId={renderPost.courseId}
              lessonId={renderPost.lessonId}
              courseTitle={renderPost.courseTitle}
              lessonTitle={renderPost.lessonTitle}
              videoUrl={renderPost.videoUrl}
            />
          )}
        </>
      )}
    </Dialog>
  );
}
