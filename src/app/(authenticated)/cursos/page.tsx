"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { 
  GraduationCap, Play, Trophy, Star, Filter, ChevronRight, Flame, Target 
} from "lucide-react";

import { useCourses } from "@/features/courses/hooks/useCourses";
import { CourseCard } from "@/features/courses/components/CourseCard";
import { coursesApi } from "@/features/courses/api";
import { AppContainer } from "@/components/shared/app-container";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Course } from "@/features/courses/types";
import { CMSLabel } from "@/components/shared/cms-label";

export default function CoursesPage() {
  const router = useRouter();
  const { data: courses, isLoading, error } = useCourses();
  const allCourses = courses || [];
  const [activeCategory, setActiveCategory] = useState("Todos");

  const { data: paths } = useQuery({
    queryKey: ['learning-paths'],
    queryFn: () => coursesApi.getLearningPaths()
  });

  // Filtrar cursos para "Continuar Assistindo"
  const continueWatching = allCourses
    .filter((c: Course & { progress_percentage?: number }) => (c.progress_percentage || 0) > 0 && (c.progress_percentage || 0) < 100)
    .sort((a: any, b: any) => (b.progress_percentage || 0) - (a.progress_percentage || 0));

  // Categorias únicas
  const categories: string[] = ["Todos", ...Array.from(new Set(allCourses.map((c: Course & { progress_percentage?: number }) => c.category).filter(Boolean))) as string[]];

  const filteredCourses = activeCategory === "Todos" 
    ? allCourses 
    : allCourses.filter((c: Course) => c.category === activeCategory);

  return (
    <AppContainer className="flex flex-col gap-12 h-full pb-40 pt-16 md:pt-20 py-10">
      
      {/* 1. DASHBOARD HERO (VERSÃO PURE ELITE) */}
      <header className="bg-white border rounded-3xl p-6 md:p-10 flex flex-col gap-6 shadow-sm">
        <div className="flex flex-col gap-2">
          <span className="text-[10px] md:text-11 font-bold uppercase tracking-[0.2em] text-primary"><CMSLabel id="courses.badge" fallback="Universidade Parceiros Promo" /></span>
          <h1 className="text-28 md:text-40 font-bold text-foreground tracking-tight leading-none">
            <CMSLabel id="courses.hero.title" fallback="Desenvolva suas habilidades" />
          </h1>
          <p className="text-15 md:text-16 text-muted-foreground max-w-xl">
            <CMSLabel id="courses.hero.subtitle" fallback="Aprenda, pratique e conquiste novos resultados com nossa metodologia de treinamentos premium." />
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 py-2 border-t pt-6">
          <div className="flex flex-col gap-0.5 min-w-[100px]">
            <span className="text-20 md:text-24 font-bold text-foreground">{allCourses.filter((c: any) => (c.progress_percentage || 0) === 100).length}</span>
            <span className="text-11 text-muted-foreground font-bold uppercase tracking-wider">Concluídos</span>
          </div>
          <div className="h-8 w-px bg-border hidden sm:block" />
          <div className="flex flex-col gap-0.5 min-w-[100px]">
            <span className="text-20 md:text-24 font-bold text-foreground">{allCourses.reduce((acc: number, c: any) => acc + (c.completed_count || 0), 0) * 10}</span>
            <span className="text-11 text-muted-foreground font-bold uppercase tracking-wider">Pontos XP</span>
          </div>
          <div className="h-8 w-px bg-border hidden sm:block" />
          <div className="flex flex-col gap-0.5 min-w-[100px]">
            <span className="text-20 md:text-24 font-bold text-foreground">{allCourses.length}</span>
            <span className="text-11 text-muted-foreground font-bold uppercase tracking-wider">Treinamentos</span>
          </div>
        </div>
      </header>

      {/* 2. CONTINUAR ASSISTINDO */}
      {continueWatching.length > 0 && (
        <section className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="flex items-center gap-2">
            <h2 className="text-14 md:text-16 font-bold tracking-tight text-foreground/80 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-primary" />
              <CMSLabel id="courses.continue.title" fallback="Continuar de onde parou" />
            </h2>
          </div>
          <div className="flex flex-col md:grid md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 w-full">
            {continueWatching.slice(0, 4).map((course: Course & { progress_percentage?: number }) => (
              <div 
                key={course.id} 
                className="group relative bg-white border border-border rounded-2xl p-5 md:p-6 shadow-sm hover:shadow-xl hover:border-primary/30 transition-all duration-300 flex flex-col w-full h-full"
              >
                <div className="flex items-start gap-4 mb-4">
                  <div className="w-16 h-16 rounded-lg bg-muted overflow-hidden shrink-0 shadow-inner group-hover:scale-105 transition-transform flex items-center justify-center border border-border/50">
                    {course.thumbnail_url ? (
                      <img src={course.thumbnail_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center">
                        <Trophy className="w-6 h-6 text-primary/40" />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col flex-1 min-w-0 py-1">
                    <h3 className="text-15 font-bold text-foreground line-clamp-2 group-hover:text-primary transition-colors leading-tight mb-1">{course.title}</h3>
                    <span className="text-12 text-muted-foreground font-bold">{course.progress_percentage}% completo</span>
                  </div>
                </div>
                <div className="h-1.5 w-full bg-muted/50 rounded-full overflow-hidden mb-5">
                  <div className="h-full bg-primary rounded-full transition-all duration-1000" style={{ width: `${course.progress_percentage}%` }} />
                </div>
                <Button 
                  onClick={() => {
                    const lastLessonId = (course as any).last_lesson_id;
                    if (lastLessonId) {
                      router.push(`/cursos/${course.id}/aulas/${lastLessonId}`);
                    } else {
                      router.push(`/cursos/${course.id}`);
                    }
                  }}
                  variant="default" 
                  className="w-full font-bold h-12 rounded-lg shadow-lg shadow-primary/10 !text-white text-14 gap-2 group/btn"
                >
                   Retomar Aula
                   <ChevronRight className="w-4 h-4 ml-0.5 text-white group-hover/btn:translate-x-1 transition-transform" />
                </Button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 3. TRILHAS EM DESTAQUE */}
      {paths && paths.length > 0 && (
        <section className="flex flex-col gap-6">
           <h2 className="text-14 font-bold tracking-tight text-muted-foreground flex items-center gap-2">
            <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
            <CMSLabel id="courses.paths.title" fallback="Trilhas Recomendadas" />
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {paths.map((path: any) => (
              <div key={path.id} className="relative group cursor-pointer bg-card border border-border/50 rounded-xl p-8 flex flex-col md:flex-row gap-6 hover:shadow-xl transition-all hover:-translate-y-1">
                <div className="flex-1 space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 bg-amber-500/10 text-amber-600 text-[10px] font-bold rounded-md tracking-tight">Formação Completa</span>
                  </div>
                  <h3 className="text-24 font-black tracking-tight">{path.title}</h3>
                  <p className="text-14 text-muted-foreground line-clamp-2">{path.description}</p>
                  <div className="flex items-center gap-3 pt-2">
                    <div className="flex -space-x-2">
                      {path.courses?.slice(0, 3).map((c: any, i: number) => (
                        <div key={i} className="w-8 h-8 rounded-full border-2 border-card bg-muted overflow-hidden flex items-center justify-center">
                          {c.thumbnail_url ? (
                            <img src={c.thumbnail_url} className="w-full h-full object-cover" />
                          ) : (
                            <GraduationCap className="w-4 h-4 text-muted-foreground/40" />
                          )}
                        </div>
                      ))}
                    </div>
                    <span className="text-12 font-bold text-muted-foreground">+{(path.courses?.length || 0)} cursos incluídos</span>
                  </div>
                </div>
                <div className="w-full md:w-32 flex flex-col items-center justify-center bg-primary text-primary-foreground rounded-lg p-4 group-hover:bg-primary/90 transition-colors">
                  <GraduationCap className="w-8 h-8 mb-2" />
                  <span className="text-[10px] font-bold text-center leading-tight">Começar Desafio</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. CATÁLOGO COMPLETO COM FILTROS */}
      <section className="flex flex-col gap-8 pt-6 border-t border-border/40">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col gap-1">
            <h2 className="text-20 font-bold tracking-tight"><CMSLabel id="courses.catalog.title" fallback="Catálogo de Estratégias" /></h2>
            <p className="text-14 text-muted-foreground font-medium"><CMSLabel id="courses.catalog.subtitle" fallback="Todos os treinamentos para sua escala." /></p>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0 scroll-hide">
            {categories.map((cat: string) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={cn(
                  "px-4 py-2 rounded-lg text-12 font-bold whitespace-nowrap transition-all",
                  activeCategory === cat
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/10"
                    : "bg-muted text-muted-foreground hover:bg-muted/80"
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {error ? (
          <div className="p-12 bg-destructive/5 border border-destructive/10 rounded-2xl text-center">
            <p className="text-destructive font-bold">Não foi possível sintonizar os cursos.</p>
          </div>
        ) : isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-80 bg-card border border-border/40 rounded-3xl animate-pulse" />
            ))}
          </div>
        ) : filteredCourses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
            {filteredCourses.map((course: Course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center p-24 bg-card border border-border/20 rounded-3xl text-center opacity-80">
            <div className="w-16 h-16 bg-muted rounded-2xl flex items-center justify-center mb-4">
              <Filter className="w-8 h-8 text-muted-foreground/40" />
            </div>
            <p className="text-16 font-bold text-muted-foreground mb-6">Nenhum curso encontrado nesta categoria.</p>
            <Button 
              variant="outline" 
              onClick={() => setActiveCategory("Todos")}
              className="rounded-xl font-bold"
            >
              Limpar Filtros
            </Button>
          </div>
        )}
      </section>

    </AppContainer>
  );
}
