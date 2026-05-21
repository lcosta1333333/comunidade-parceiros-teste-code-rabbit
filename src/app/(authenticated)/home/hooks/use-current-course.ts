import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/providers/auth-provider";

/**
 * Busca o curso em progresso mais recente do usuário logado.
 * Retorna null se o usuário não tem nenhum progresso registrado.
 */
export function useCurrentCourse() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["home", "current-course", user?.id],
    queryFn: async () => {
      if (!user) return null;

      // 1. Buscar a última aula completada pelo usuário (mais recente)
      const { data: latestProgress, error: progressError } = await supabase
        .from("user_progress")
        .select("lesson_id, completed_at")
        .eq("user_id", user.id)
        .eq("completed", true)
        .order("completed_at", { ascending: false })
        .limit(1);

      if (progressError) throw progressError;
      if (!latestProgress || latestProgress.length === 0) return null;

      // 2. Descobrir o curso dessa aula
      const { data: lessonData, error: lessonError } = await supabase
        .from("lessons")
        .select("id, module_id, modules!inner(id, course_id, title, courses!inner(id, title))")
        .eq("id", latestProgress[0].lesson_id)
        .single();

      if (lessonError || !lessonData) return null;

      const courseModule = lessonData.modules as any;
      const course = courseModule.courses as any;
      const courseId = course.id as string;

      // 3. Contar total de aulas do curso
      const { data: allModules } = await supabase
        .from("modules")
        .select("id")
        .eq("course_id", courseId);

      const moduleIds = (allModules || []).map((m: any) => m.id);

      const { count: totalLessons } = await supabase
        .from("lessons")
        .select("id", { count: "exact", head: true })
        .in("module_id", moduleIds);

      // 4. Contar aulas completadas pelo usuário neste curso
      const { data: allLessonsInCourse } = await supabase
        .from("lessons")
        .select("id")
        .in("module_id", moduleIds);

      const lessonIds = (allLessonsInCourse || []).map((l: any) => l.id);

      const { count: completedLessons } = await supabase
        .from("user_progress")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("completed", true)
        .in("lesson_id", lessonIds);

      const total = totalLessons || 1;
      const completed = completedLessons || 0;
      const progress = Math.round((completed / total) * 100);

      // 5. Encontrar a próxima aula não concluída
      const { data: completedLessonIds } = await supabase
        .from("user_progress")
        .select("lesson_id")
        .eq("user_id", user.id)
        .eq("completed", true)
        .in("lesson_id", lessonIds);

      const completedSet = new Set((completedLessonIds || []).map((r: any) => r.lesson_id));

      const { data: orderedLessons } = await supabase
        .from("lessons")
        .select("id, title, order, module_id")
        .in("module_id", moduleIds)
        .order("order", { ascending: true });

      // Ordenar por módulo e depois por order
      const moduleOrderMap = new Map<string, number>((allModules || []).map((m: any, i: number) => [m.id, i]));
      const sorted = (orderedLessons || []).sort((a: any, b: any) => {
        const mA = moduleOrderMap.get(a.module_id) ?? 0;
        const mB = moduleOrderMap.get(b.module_id) ?? 0;
        if (mA !== mB) return mA - mB;
        return a.order - b.order;
      });

      const nextLesson = sorted.find((l: any) => !completedSet.has(l.id));
      const currentLessonTitle = nextLesson?.title || sorted[sorted.length - 1]?.title || "—";

      return {
        id: courseId,
        title: course.title as string,
        lesson: currentLessonTitle,
        module: courseModule.title as string,
        progress,
        totalLessons: total,
        currentLessonIndex: completed,
      };
    },
    enabled: !!user,
    staleTime: 1000 * 60 * 5,
  });
}
