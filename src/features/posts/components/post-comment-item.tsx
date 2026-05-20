"use client";

import { useProfileModal } from "@/providers/profile-modal-provider";
import { PostComment } from "../types";
import { MoreVertical, Flag, UserCircle } from "lucide-react";
import { 
  DropdownMenu, 
  DropdownMenuTrigger, 
  DropdownMenuContent, 
  DropdownMenuItem 
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ReportDialog } from "@/features/moderation/components/report-dialog";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { formatTimeAgo } from "@/lib/utils/format-time-ago";

import { PostCommentInput } from "./post-comment-input";

interface PostCommentItemProps {
  comment: PostComment;
  postId: string;
}

export function PostCommentItem({ comment, postId }: PostCommentItemProps) {
  const { openProfile } = useProfileModal();
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isReplying, setIsReplying] = useState(false);

  const handleAuthorClick = () => {
    if (comment.author.id) openProfile(comment.author.id);
  };

  return (
    <>
      <article className={cn(
        "flex gap-s pt-md border-t border-border/40 first:border-0 first:pt-0 group/comment",
        comment.parentId && "ml-12 border-none pt-2 mt-2 pl-4 border-l-2 border-border/20"
      )}>
        <button
          onClick={handleAuthorClick}
          className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center overflow-hidden bg-muted border border-border/50 hover:opacity-80 transition-opacity"
        >
          {comment.author.avatarUrl ? (
            <img src={comment.author.avatarUrl} alt={comment.author.name} className="w-full h-full object-cover" />
          ) : (
            <UserCircle className="w-full h-full text-muted-foreground/30 p-1" />
          )}
        </button>
        <div className="flex flex-col gap-3xs flex-1">
          <header className="flex items-center justify-between">
            <div className="flex items-center gap-xs">
              <button
                onClick={handleAuthorClick}
                className="text-14 font-semibold text-foreground tracking-tight hover:underline"
              >
                {comment.author.name}
              </button>
              <span className="text-12 text-muted-foreground/50 hidden sm:inline">•</span>
              <time className="text-12 text-muted-foreground">
                {formatTimeAgo(comment.createdAt)}
              </time>
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger render={
                <Button variant="ghost" className="h-7 w-7 p-0 hover:bg-accent/80 rounded-full opacity-0 group-hover/comment:opacity-100 transition-opacity">
                  <MoreVertical className="w-3.5 h-3.5 text-muted-foreground" />
                </Button>
              } />
              <DropdownMenuContent align="end" className="w-36">
                <DropdownMenuItem onClick={() => setIsReportModalOpen(true)} className="text-red-500 hover:bg-red-50 cursor-pointer text-xs font-medium focus:text-red-600">
                  <Flag className="w-3.5 h-3.5 mr-2" />
                  Denunciar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </header>
          <div className="text-14 text-foreground/90 leading-relaxed whitespace-pre-wrap break-words">
            {comment.body.split(/(@\w+)/g).map((part, i) => {
              if (part.startsWith('@')) {
                return (
                  <span key={i} className="text-primary font-bold hover:underline cursor-pointer">
                    {part}
                  </span>
                );
              }
              return part;
            })}
          </div>
          
          <div className="flex items-center gap-4 mt-1">
            <button 
              onClick={() => setIsReplying(!isReplying)}
              className="text-xs font-bold text-muted-foreground hover:text-primary transition-colors uppercase tracking-tight"
            >
              {isReplying ? "Cancelar" : "Responder"}
            </button>
          </div>

          {isReplying && (
            <div className="mt-4 animate-in slide-in-from-top-2 duration-200">
              <PostCommentInput 
                postId={postId} 
                parentId={comment.id} 
                onSuccess={() => setIsReplying(false)}
                autoFocus
              />
            </div>
          )}

          {/* RENDERING REPLIES (Recursive) */}
          {comment.replies && comment.replies.length > 0 && (
            <div className="mt-4 flex flex-col gap-4">
              {comment.replies.map((reply: any) => (
                <PostCommentItem key={reply.id} comment={reply} postId={postId} />
              ))}
            </div>
          )}
        </div>
      </article>

      <ReportDialog
        isOpen={isReportModalOpen}
        onOpenChange={setIsReportModalOpen}
        targetId={comment.id}
        targetType="comment"
      />
    </>
  );
}
