// components/LessonPlayer.tsx
"use client";

import { CheckCircle, Circle, MessageSquare, ChevronLeft, ChevronRight, File, Link as LinkIcon, Download, ExternalLink } from 'lucide-react';
import { Lesson, UserProgress } from '../types';
import { useToggleProgress } from '../hooks/useToggleProgress';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

interface LessonPlayerProps {
  userId: string;
  courseId: string;
  courseTitle: string;
  lesson: Lesson;
  progress: UserProgress[];
  nextLessonId?: string;
  prevLessonId?: string;
}

import { VideoPlayer } from './VideoPlayer';
import ReactMarkdown from 'react-markdown';
import { toast } from 'sonner';

export function LessonPlayer({ 
  userId, 
  courseId,
  courseTitle,
  lesson, 
  progress,
  nextLessonId,
  prevLessonId
}: LessonPlayerProps) {
  const router = useRouter();
  const { mutate: toggleProgress, isPending } = useToggleProgress();
  const isCompleted = progress.some(p => p.lesson_id === lesson.id && p.completed);

  const handleToggle = () => {
    const newState = !isCompleted;
    toggleProgress({ 
      userId, 
      lessonId: lesson.id, 
      completed: newState 
    }, {
      onSuccess: () => {
        if (newState) {
          toast.success("Aula concluída! +15 XP ganhos.", {
            description: "Continue assim para subir no ranking!",
            duration: 5000,
          });
        }
      },
      onError: () => {
        toast.error("Erro ao atualizar progresso. Tente novamente.");
      }
    });
  };

  const handleDiscuss = () => {
    toast.info("Redirecionando para a comunidade...", { duration: 2000 });
    // Pré-preenche os dados para o PostComposer na página da comunidade
    const _title = encodeURIComponent(`Dúvida sobre: ${lesson.title}`);
    const _body = encodeURIComponent(`Estou na aula '${lesson.title}' e tenho a seguinte dúvida:\n\n`);
    
    // Novos parâmetros de contexto
    const params = new URLSearchParams({
      openComposer: 'true',
      title: `Dúvida sobre: ${lesson.title}`,
      body: `Estou na aula '${lesson.title}' e tenho a seguinte dúvida:\n\n`,
      courseId,
      lessonId: lesson.id,
      courseTitle,
      lessonTitle: lesson.title,
      videoUrl: lesson.video_url || ''
    });

    router.push(`/comunidade?${params.toString()}`);
  };

  return (
    <div className="flex-1 flex flex-col bg-background min-h-0 border-r border-border/40">
      {/* Header da Aula */}
      <div className="p-xl border-b border-border/40 bg-card">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <button 
              onClick={() => router.push('/cursos')}
              className="p-2 -ml-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-full transition-all shrink-0"
              title="Voltar para cursos"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <h1 className="text-24 font-bold text-foreground truncate">{lesson.title}</h1>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={handleToggle}
              disabled={isPending}
              className={cn(
                "flex items-center gap-2 px-6 h-11 rounded-xl font-bold transition-all shadow-md active:scale-95 disabled:opacity-70 disabled:cursor-wait",
                isCompleted 
                  ? "bg-success text-success-foreground hover:bg-success/90" 
                  : "bg-primary text-primary-foreground hover:bg-primary/90"
              )}
            >
              {isPending ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : isCompleted ? (
                <>
                  <CheckCircle className="w-5 h-5" />
                  Concluída
                </>
              ) : (
                <>
                  <Circle className="w-5 h-5" />
                  Marcar
                </>
              )}
            </button>

            <button
              onClick={handleDiscuss}
              className="flex items-center gap-xs px-lg py-s bg-card border border-border rounded-m font-medium hover:bg-muted transition-all shadow-sm"
            >
              <MessageSquare className="w-5 h-5" />
              Discutir esta aula
            </button>
          </div>
        </div>
      </div>

      {/* Conteúdo da Aula */}
      <div className="flex-1 overflow-y-auto p-2xl">
        <div className="max-w-4xl mx-auto flex flex-col gap-xl">
          {/* Vídeo */}
          {lesson.video_url && (
            <div className="shadow-2xl rounded-2xl overflow-hidden bg-black ring-1 ring-white/10">
              <VideoPlayer url={lesson.video_url} />
            </div>
          )}

          {/* Texto / Materiais (Markdown) */}
          <div className="bg-card border border-border/40 rounded-3xl p-2xl shadow-sm min-h-[100px]">
            <div className="prose prose-slate max-w-none prose-sm sm:prose-base dark:prose-invert">
              {lesson.content && (
                <ReactMarkdown>{lesson.content}</ReactMarkdown>
              )}
            </div>

            {/* Materiais de Apoio (Links e Arquivos) */}
            {lesson.materials && lesson.materials.length > 0 && (
              <div className="mt-xl pt-xl border-t border-border/40">
                <h3 className="text-14 font-black uppercase tracking-widest text-muted-foreground mb-4">Material de Apoio</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {lesson.materials.map((material) => (
                    <a 
                      key={material.id}
                      href={material.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 p-4 rounded-2xl border border-border/60 bg-background/50 hover:border-primary/40 hover:bg-muted/50 transition-all group"
                    >
                      <div className={cn(
                        "p-2.5 rounded-xl shrink-0 transition-transform group-hover:scale-110",
                        material.type === 'file' ? "bg-blue-500/10 text-blue-500" : "bg-orange-500/10 text-orange-500"
                      )}>
                        {material.type === 'file' ? <File className="w-5 h-5" /> : <LinkIcon className="w-5 h-5" />}
                      </div>
                      <div className="flex flex-col min-w-0 flex-1">
                        <span className="text-14 font-bold truncate group-hover:text-primary transition-colors">{material.title}</span>
                        <span className="text-11 text-muted-foreground truncate uppercase font-black tracking-tighter opacity-60">
                          {material.type === 'file' ? 'Arquivo para Download' : 'Link Externo'}
                        </span>
                      </div>
                      <div className="text-muted-foreground group-hover:text-primary transition-colors">
                        {material.type === 'file' ? <Download className="w-4 h-4" /> : <ExternalLink className="w-4 h-4" />}
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {isCompleted && (
              <div className="mt-2xl p-xl bg-success/10 border border-success/20 rounded-2xl flex flex-col items-center gap-sm text-center animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="w-12 h-12 bg-success/20 rounded-full flex items-center justify-center">
                  <CheckCircle className="w-6 h-6 text-success" />
                </div>
                <h3 className="text-18 font-bold text-success">Aula concluída!</h3>
                <p className="text-14 text-muted-foreground">
                  Você ganhou <span className="font-bold text-foreground">+15 pontos</span> no ranking.
                </p>
                {nextLessonId && (
                  <Button 
                    onClick={() => router.push(`/cursos/${courseId}/aulas/${nextLessonId}`)}
                    className="mt-4 bg-success text-success-foreground hover:bg-success/90 font-bold px-8 h-11 rounded-xl shadow-lg shadow-success/20"
                  >
                    Ir para próxima aula
                    <ChevronRight className="w-4 h-4 ml-2" />
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Navegação Inferior */}
      <div className="p-lg border-t border-border/40 bg-card/50 backdrop-blur-sm">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <button
            onClick={() => prevLessonId && router.push(`/cursos/${courseId}/aulas/${prevLessonId}`)}
            disabled={!prevLessonId}
            className="flex items-center gap-sm px-md py-s text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors font-medium"
          >
            <ChevronLeft className="w-5 h-5" />
            Aula anterior
          </button>

          <button
            onClick={() => nextLessonId && router.push(`/cursos/${courseId}/aulas/${nextLessonId}`)}
            disabled={!nextLessonId}
            className={cn(
              "flex items-center gap-sm px-lg py-s bg-primary text-primary-foreground rounded-lg transition-all font-bold shadow-sm hover:shadow-lg active:scale-95 disabled:opacity-30 disabled:pointer-events-none",
              !nextLessonId && "hidden"
            )}
          >
            Próxima aula
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
