import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/providers/auth-provider";

export interface RecommendedCourse {
  id: string;
  title: string;
  type: string;
}

/**
 * Busca cursos que o usuário ainda NÃO começou.
 * Se o usuário já começou algum curso, retorna cursos avançados.
 * Se não começou nenhum, retorna cursos base.
 */
export function useRecommendedCourses(limit = 3) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["home", "recommended-courses", user?.id, limit],
    queryFn: async (): Promise<RecommendedCourse[]> => {
      // 1. Buscar todos os cursos publicados
      const { data: allCourses, error: coursesError } = await supabase
        .from("courses")
        .select("id, title")
        .eq("is_published", true)
        .order("created_at", { ascending: false });

      if (coursesError) throw coursesError;
      if (!allCourses || allCourses.length === 0) return [];

      if (!user) {
        // Sem user logado, retorna os primeiros cursos como "básicos"
        return allCourses.slice(0, limit).map((c: any) => ({
          id: c.id,
          title: c.title,
          type: "Trilha Base",
        }));
      }

      // 2. Descobrir em quais cursos o usuário já tem progresso
      const { data: userProgress } = await supabase
        .from("user_progress")
        .select("lesson_id")
        .eq("user_id", user.id);

      const userLessonIds = new Set((userProgress || []).map((p: any) => p.lesson_id));

      // Identificar cursos que o usuário já começou
      const startedCourseIds = new Set<string>();

      for (const course of allCourses) {
        const { data: modules } = await supabase
          .from("modules")
          .select("id")
          .eq("course_id", course.id);

        if (!modules || modules.length === 0) continue;

        const { data: lessons } = await supabase
          .from("lessons")
          .select("id")
          .in("module_id", modules.map((m: any) => m.id));

        const hasProgress = (lessons || []).some((l: any) => userLessonIds.has(l.id));
        if (hasProgress) {
          startedCourseIds.add(course.id);
        }
      }

      // 3. Filtrar cursos não iniciados
      const notStarted = allCourses.filter((c: any) => !startedCourseIds.has(c.id));

      // Se não tem cursos não iniciados, retorna os que existem como "Em progresso"
      if (notStarted.length === 0) {
        return allCourses.slice(0, limit).map((c: any) => ({
          id: c.id,
          title: c.title,
          type: startedCourseIds.has(c.id) ? "Continuar" : "Trilha Base",
        }));
      }

      return notStarted.slice(0, limit).map((c: any) => ({
        id: c.id,
        title: c.title,
        type: startedCourseIds.size > 0 ? "Curso Recomendado" : "Trilha Base",
      }));
    },
    enabled: true,
    staleTime: 1000 * 60 * 5,
  });
}
