// src/app/(authenticated)/cursos/[courseId]/page.tsx
"use client";

import { useParams, useRouter } from "next/navigation";
import { useCourseDetail } from "@/features/courses/hooks/useCourseDetail";
import { BookOpen, Play, CheckCircle2, ChevronRight } from "lucide-react";
import { useUserProgress } from "@/features/courses/hooks/useUserProgress";
import { useAuth } from "@/providers/auth-provider";

export default function CourseDetailPage() {
  const { courseId } = useParams() as { courseId: string };
  const router = useRouter();
  const { user } = useAuth();
  const { data: courseData, isLoading } = useCourseDetail(courseId);
  const { data: progress } = useUserProgress(user?.id || "");

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!courseData) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-md text-center">
        <h2 className="text-24 font-bold text-foreground">Curso não encontrado</h2>
        <p className="text-muted-foreground mb-md">O curso que você está procurando não existe ou não está mais disponível.</p>
        <button
          onClick={() => router.push('/cursos')}
          className="px-xl py-s bg-primary text-primary-foreground rounded-m font-bold hover:bg-primary/90 transition-all"
        >
          Voltar para a lista de cursos
        </button>
      </div>
    );
  }

  const lessons = courseData.lessons || [];
  const completedCount = progress?.filter(p => lessons.some(l => l.id === p.lesson_id) && p.completed).length || 0;
  const totalLessons = lessons.length;
  const progressPercentage = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;
  const isCompleted = progressPercentage === 100;
  const firstLessonId = lessons[0]?.id;



  return (
    <div className="px-6 lg:px-[88px] pt-4 md:pt-8 pb-10 md:pb-12">
      <div className="flex flex-col gap-2xl max-w-5xl mx-auto">
      {/* Hero Section */}
      <header className="bg-card border border-border/40 p-2xl rounded-l shadow-sm flex flex-col md:flex-row gap-2xl items-start">
        <div className="w-20 h-20 bg-primary/10 rounded-xl flex items-center justify-center flex-shrink-0">
          <BookOpen className="w-10 h-10 text-primary" />
        </div>
        <div className="flex-1 flex flex-col gap-md">
          <h1 className="text-32 font-bold text-foreground tracking-tight">{courseData.course.title}</h1>
          <p className="text-18 text-muted-foreground leading-relaxed">
            {courseData.course.description}
          </p>
            <div className="flex flex-col gap-xs mt-md">
              <div className="flex items-center justify-between text-14">
                <span className="text-muted-foreground">
                  <span className="font-bold text-foreground">{completedCount}</span> de
                  <span className="font-bold text-foreground"> {totalLessons}</span> aulas concluídas
                </span>
                <span className="font-bold text-primary">{progressPercentage}%</span>
              </div>
              <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary transition-all duration-700 ease-out"
                  style={{ width: `${progressPercentage}%` }}
                />
              </div>
            </div>

            <div className="flex items-center gap-lg mt-md">
              <button
                onClick={() => firstLessonId && router.push(`/cursos/${courseId}/aulas/${firstLessonId}`)}
                disabled={!firstLessonId}
                className="flex items-center gap-sm px-2xl py-md bg-primary text-primary-foreground font-bold rounded-m hover:bg-primary/90 transition-all shadow-md group"
              >
                <Play className="w-5 h-5 fill-current" />
                {progressPercentage > 0 ? 'Continuar curso' : 'Começar agora'}
                <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
              {isCompleted && (
                <div className="flex items-center gap-xs text-success font-bold">
                  <CheckCircle2 className="w-5 h-5" />
                  Curso Completo!
                </div>
              )}
            </div>
          </div>
      </header>

      {/* Conteúdo */}
      <div className="flex flex-col gap-xl">
        <h2 className="text-24 font-bold text-foreground tracking-tight">Conteúdo do treinamento</h2>

        <div className="flex flex-col gap-md">
          {courseData.modules.map((module) => (
            <div key={module.id} className="bg-card border border-border/40 rounded-l shadow-sm overflow-hidden">
              <div className="px-xl py-lg bg-muted/30 border-b border-border/40">
                <h3 className="text-16 font-bold text-foreground">{module.title}</h3>
              </div>
              <div className="flex flex-col divide-y divide-border/40">
                {courseData.lessons
                  .filter(l => l.module_id === module.id)
                  .map((lesson) => {
                    const isCompleted = progress?.some(p => p.lesson_id === lesson.id && p.completed);
                    return (
                      <button
                        key={lesson.id}
                        onClick={() => router.push(`/cursos/${courseId}/aulas/${lesson.id}`)}
                        className="flex items-center justify-between px-xl py-lg hover:bg-muted/50 transition-colors text-left group"
                      >
                        <div className="flex items-center gap-md">
                          {isCompleted ? (
                            <CheckCircle2 className="w-5 h-5 text-success" />
                          ) : (
                            <div className="w-5 h-5 border-2 border-muted-foreground/30 rounded-full group-hover:border-primary/50" />
                          )}
                          <span className="text-15 font-medium text-foreground group-hover:text-primary transition-colors">
                            {lesson.title}
                          </span>
                        </div>
                        <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-all" />
                      </button>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      </div>
      </div>
    </div>
  );
}
