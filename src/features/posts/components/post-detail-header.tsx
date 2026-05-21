"use client";

import { useProfileModal } from "@/providers/profile-modal-provider";
import { PostDetail } from "../types";
import { formatTimeAgo } from "@/lib/utils/format-time-ago";
import { MoreVertical, Flag, Edit2, Trash2 } from "lucide-react";
import { 
  DropdownMenu, 
  DropdownMenuTrigger, 
  DropdownMenuContent, 
  DropdownMenuItem 
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ReportDialog } from "@/features/moderation/components/report-dialog";
import { useState } from "react";
import { useAuth } from "@/providers/auth-provider";
import { deletePost } from "../api/delete-post";
import { useQueryClient } from "@tanstack/react-query";
import { PostComposer } from "./post-composer";
import { toast } from "sonner";

export function PostDetailHeader({ post, onClose }: { post: PostDetail, onClose?: () => void }) {
  const { openProfile } = useProfileModal();
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [_isDeleting, setIsDeleting] = useState(false);
  
  const { user, isAdmin } = useAuth();
  const queryClient = useQueryClient();

  const canEdit = user?.id === post.author.id;
  const canDelete = user?.id === post.author.id || isAdmin;

  const handleDelete = async () => {
    if (!confirm("Tem certeza que deseja deletar este post?")) return;
    setIsDeleting(true);
    try {
      await deletePost(post.id);
      toast.success("Post deletado com sucesso.");
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      if (onClose) onClose();
    } catch {
      toast.error("Erro ao deletar post. Tente novamente.");
    } finally {
      setIsDeleting(false);
    }
  };


  const names = post.author.name.trim().split(" ");
  const initials = names.length > 1
    ? (names[0][0] + names[names.length - 1][0]).toUpperCase()
    : names[0].substring(0, 2).toUpperCase();

  const handleAuthorClick = () => {
    if (post.author.id) openProfile(post.author.id);
  };

  return (
    <>
      <header className="flex flex-col gap-md border-b border-border/40 pb-md relative group">
        {/* Título & Subtítulo */}
        <div className="flex flex-col gap-xs pr-10">
          <h1 className="text-24 md:text-32 font-bold text-foreground leading-tight tracking-tight break-words">
            {post.title}
          </h1>
          {post.subtitle && (
            <h2 className="text-16 md:text-20 font-medium text-muted-foreground leading-snug break-words">
              {post.subtitle}
            </h2>
          )}
        </div>

        {/* Metadados Autor & Ações */}
        <div className="flex items-center justify-between gap-s">
          <div className="flex items-center gap-s">
            <button
              onClick={handleAuthorClick}
              className="flex-shrink-0 w-8 h-8 bg-muted rounded-full flex flex-col items-center justify-center text-14 font-semibold text-muted-foreground overflow-hidden border border-border/50 hover:opacity-80 transition-opacity"
            >
              {post.author.avatarUrl ? (
                <img src={post.author.avatarUrl} alt={post.author.name} className="w-full h-full object-cover" />
              ) : (
                <span>{initials}</span>
              )}
            </button>
            <div className="flex flex-col">
              <button
                onClick={handleAuthorClick}
                className="text-14 font-bold text-foreground leading-none tracking-tight hover:underline text-left"
              >
                {post.author.name}
              </button>
              <span className="text-12 font-medium text-muted-foreground mt-2xs">
                Publicado há {formatTimeAgo(post.createdAt)}
              </span>
            </div>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger render={
              <Button variant="ghost" className="h-8 w-8 p-0 hover:bg-accent/80 rounded-full">
                <MoreVertical className="w-4 h-4 text-muted-foreground" />
                <span className="sr-only">Opções</span>
              </Button>
            } />
            <DropdownMenuContent align="end" className="w-40">
              {canEdit && (
                <DropdownMenuItem onClick={() => setIsEditModalOpen(true)} className="cursor-pointer font-medium">
                  <Edit2 className="w-4 h-4 mr-2" />
                  Editar
                </DropdownMenuItem>
              )}
              {canDelete && (
                <DropdownMenuItem onClick={handleDelete} className="text-red-500 hover:bg-red-50 cursor-pointer font-medium">
                  <Trash2 className="w-4 h-4 mr-2" />
                  Deletar
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={() => setIsReportModalOpen(true)} className="text-amber-500 hover:bg-amber-50 cursor-pointer font-medium">
                <Flag className="w-4 h-4 mr-2" />
                Denunciar
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <ReportDialog
        isOpen={isReportModalOpen}
        onOpenChange={setIsReportModalOpen}
        targetId={post.id}
        targetType="post"
      />

      {canEdit && (
        <PostComposer
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          postIdToEdit={post.id}
          defaultTitle={post.title}
          defaultSubtitle={post.subtitle}
          defaultBody={post.body}
        />
      )}
    </>
  );
}
