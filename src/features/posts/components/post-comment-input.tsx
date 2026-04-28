"use client";

import { useState, useRef, useEffect } from "react";
import { useCreateComment } from "../hooks/use-create-comment";
import { useAuth } from "@/providers/auth-provider";
import { cn } from "@/lib/utils";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface PostCommentInputProps {
  postId: string;
  parentId?: string;
  onSuccess?: () => void;
  autoFocus?: boolean;
}

export function PostCommentInput({ postId, parentId, onSuccess, autoFocus }: PostCommentInputProps) {
  const [body, setBody] = useState("");
  const { mutateAsync: createComment, isPending: isSubmitting } = useCreateComment();
  const { user } = useAuth();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto focus quando solicitado
  useEffect(() => {
    if (autoFocus) {
      setTimeout(() => textareaRef.current?.focus(), 100);
    }
  }, [autoFocus]);

  const handleSubmit = async () => {
    if (!body.trim() || isSubmitting) return;

    try {
      await createComment({ 
        postId, 
        body: body.trim(),
        authorId: user?.id,
        parentId
      });
      toast.success("Comentário enviado!", {
        description: "Você ganhou +5 XP.",
      });
      setBody("");
      onSuccess?.();
      
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
    } catch (error: any) {
      console.error("Falha ao adicionar comentário:", error);
      toast.error("Erro ao enviar comentário.", {
        description: error.message || "Tente novamente mais tarde."
      });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setBody(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
  };

  const userAvatar = user?.user_metadata?.avatar_url || "";
  const userName = user?.user_metadata?.full_name || user?.email || "Usuário";
  const userInitials = userName.substring(0, 2).toUpperCase();

  const trimmedBody = body.trim();
  const isTooShort = trimmedBody.length > 0 && trimmedBody.length < 5;
  const canSubmit = trimmedBody.length >= 5 && !isSubmitting;

  return (
    <div className="flex items-start gap-4">
      <Avatar className="w-11 h-11 border border-border/40 shrink-0 ring-2 ring-background/50 shadow-sm">
        {userAvatar ? (
          <AvatarImage src={userAvatar} className="object-cover" />
        ) : (
          <AvatarFallback className="bg-primary/10 text-primary text-13 font-bold">
            {userInitials}
          </AvatarFallback>
        )}
      </Avatar>
      
      <div className="flex-1 relative group bg-muted/30 rounded-2xl border border-transparent focus-within:border-primary/20 transition-all focus-within:bg-background/80">
        <textarea
          ref={textareaRef}
          value={body}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          disabled={isSubmitting}
          placeholder="O que você acha? (mín. 5 letras)"
          rows={1}
          className="w-full resize-none bg-transparent border-none rounded-2xl px-5 py-3 text-14 font-medium text-foreground outline-none transition-all placeholder:text-muted-foreground/50 break-words overflow-y-auto min-h-[48px] max-h-[120px] custom-scrollbar"
        />
        
        <div className="absolute right-3 bottom-2 flex items-center gap-2">
          {isTooShort && (
            <span className="text-10 font-bold text-red-500/60 transition-all animate-in fade-in">
              {5 - trimmedBody.length} faltam
            </span>
          )}
          <Button 
            size="sm"
            onClick={handleSubmit}
            disabled={!canSubmit}
            className={cn(
              "h-8 px-4 rounded-lg font-bold text-13 tracking-tight transition-all",
              canSubmit ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20 hover:scale-105 active:scale-95" : "bg-transparent text-muted-foreground/30"
            )}
          >
            Postar
          </Button>
        </div>
      </div>
    </div>
  );
}
