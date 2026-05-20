"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { PostDetail } from "../types";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { X, Play, ArrowRight, Maximize2 } from "lucide-react";
import { VideoPlayer } from "@/features/courses/components/VideoPlayer";
import { Button } from "@/components/ui/button";

export function PostDetailBody({ post }: { post: PostDetail }) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Fechar ao pressionar Escape
  useEffect(() => {
    if (!isFullscreen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsFullscreen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isFullscreen]);

  // Regex simples para destacar menções @nome
  const renderContent = (content: string) => {
    return content.split(/(@\w+)/g).map((part, i) => {
      if (part.startsWith('@')) {
        return <span key={i} className="text-primary font-bold hover:underline cursor-pointer">{part}</span>;
      }
      return part;
    });
  };

  return (
    <div className="flex flex-col gap-6">
      {post.lessonId && (
        <div className="flex flex-col gap-4 p-6 bg-primary/5 border border-primary/10 rounded-2xl animate-in fade-in slide-in-from-top-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-col">
              <span className="text-11 font-bold text-primary uppercase tracking-wider mb-1">Aula Vinculada</span>
              <h3 className="text-18 font-bold text-foreground">{post.lessonTitle}</h3>
              <p className="text-14 text-muted-foreground">{post.courseTitle}</p>
            </div>
            <Button
              className="font-bold gap-2 rounded-xl px-6 h-11 shadow-lg shadow-primary/10"
              onClick={() => window.location.href = `/cursos/${post.courseId}/aulas/${post.lessonId}`}
            >
              Ir para aula completa
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>

          {post.videoUrl && (
            <div className="mt-2 shadow-2xl rounded-2xl overflow-hidden ring-1 ring-white/10 bg-black">
              <VideoPlayer url={post.videoUrl} />
            </div>
          )}
        </div>
      )}

      {post.imageUrl && !post.lessonId && (
        <>
          {/* Thumbnail da imagem */}
          <div className="relative group cursor-zoom-in">
            <img
              src={post.imageUrl}
              alt={post.title}
              onClick={() => setIsFullscreen(true)}
              className="w-full h-auto object-contain max-h-[500px] rounded-2xl border border-border/40 shadow-sm bg-muted/30 transition-all duration-300 hover:brightness-90"
            />
            {/* Indicador de expand */}
            <div className="absolute bottom-3 right-3 p-2 bg-black/50 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200">
              <Maximize2 className="w-4 h-4 text-white" />
            </div>
          </div>

          {/* Overlay fullscreen via Portal */}
          {isFullscreen &&
            createPortal(
              <div
                className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center cursor-zoom-out"
                onClick={() => setIsFullscreen(false)}
              >
                {/* Botão fechar */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsFullscreen(false);
                  }}
                  className="absolute top-4 right-4 z-[101] p-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
                  aria-label="Fechar"
                >
                  <X className="w-6 h-6 text-white" />
                </button>

                {/* Imagem */}
                <img
                  src={post.imageUrl}
                  alt={post.title}
                  onClick={(e) => e.stopPropagation()}
                  className="max-w-[90vw] max-h-[90vh] object-contain rounded-lg shadow-2xl"
                />
              </div>,
              document.body
            )}
        </>
      )}

      <div className="text-16 md:text-20 text-foreground/90 leading-relaxed whitespace-pre-wrap prose prose-neutral dark:prose-invert max-w-none">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            p: ({ children }) => <p className="mb-4">{typeof children === 'string' ? renderContent(children) : children}</p>,
          }}
        >
          {post.body}
        </ReactMarkdown>
      </div>
    </div>
  );
}
