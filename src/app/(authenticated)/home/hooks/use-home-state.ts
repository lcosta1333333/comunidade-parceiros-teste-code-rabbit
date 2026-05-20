import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/providers/auth-provider";
import type { HomeState } from "../utils/home-logic";
import { useCurrentCourse } from "./use-current-course";

/**
 * Hook principal da Home. Agrega dados reais do Supabase no formato HomeState.
 * Retorna { state, isLoading } para a page consumir com getHomeViewState().
 */
export function useHomeState() {
  const { user, isInitialized } = useAuth();
  const { data: currentCourse, isLoading: isCourseLoading, error: courseError } = useCurrentCourse();

  const { data: activityFlags, isLoading: isFlagsLoading, error: flagsError } = useQuery({
    queryKey: ["home", "activity-flags", user?.id],
    queryFn: async () => {
      if (!user) return { hasPosted: false, hasCommented: false, hasStartedCourse: false };

      // Verificar se já postou
      const { count: postCount } = await supabase
        .from("posts")
        .select("id", { count: "exact", head: true })
        .eq("author_id", user.id);

      // Verificar se já comentou
      const { count: commentCount } = await supabase
        .from("comments")
        .select("id", { count: "exact", head: true })
        .eq("author_id", user.id);

      // Verificar se já tem progresso em algum curso
      const { count: progressCount } = await supabase
        .from("user_progress")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id);

      return {
        hasPosted: (postCount || 0) > 0,
        hasCommented: (commentCount || 0) > 0,
        hasStartedCourse: (progressCount || 0) > 0,
      };
    },
    enabled: !!user && isInitialized,
    staleTime: 1000 * 60 * 5,
  });

  // Buscar perfil e pontos do user
  const { data: userStats, isLoading: isProfileLoading, error: profileError } = useQuery({
    queryKey: ["home", "user-stats-profile", user?.id],
    queryFn: async () => {
      if (!user) return null;
      
      const [{ data: profile }, { data: stats }] = await Promise.all([
        supabase
          .from("profiles")
          .select("name, avatar_url")
          .eq("id", user.id)
          .maybeSingle(),
        supabase
          .from("user_stats")
          .select("total_points")
          .eq("user_id", user.id)
          .maybeSingle(),
      ]);

      return {
        name: profile?.name,
        avatarUrl: profile?.avatar_url,
        xp: stats?.total_points || 0
      };
    },
    enabled: !!user && isInitialized,
    staleTime: 1000 * 60 * 5,
  });

  // Calcular progresso geral (cursos totais vs completados) 
  const { data: overallProgress, isLoading: isProgressLoading, error: progressError } = useQuery({
    queryKey: ["home", "overall-progress", user?.id],
    queryFn: async () => {
      if (!user) return 0;

      // Total de aulas de todos os cursos publicados
      const { data: publishedCourses } = await supabase
        .from("courses")
        .select("id")
        .eq("is_published", true);

      if (!publishedCourses || publishedCourses.length === 0) return 0;

      const courseIds = publishedCourses.map((c: any) => c.id);
      const { data: modules } = await supabase
        .from("modules")
        .select("id")
        .in("course_id", courseIds);

      if (!modules || modules.length === 0) return 0;

      const moduleIds = modules.map((m: any) => m.id);
      const { count: totalLessons } = await supabase
        .from("lessons")
        .select("id", { count: "exact", head: true })
        .in("module_id", moduleIds);

      if (!totalLessons || totalLessons === 0) return 0;

      // Aulas completadas pelo user
      const { data: allLessons } = await supabase
        .from("lessons")
        .select("id")
        .in("module_id", moduleIds);

      const lessonIds = (allLessons || []).map((l: any) => l.id);

      const { count: completedLessons } = await supabase
        .from("user_progress")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("completed", true)
        .in("lesson_id", lessonIds);

      return Math.round(((completedLessons || 0) / totalLessons) * 100);
    },
    enabled: !!user && isInitialized,
    staleTime: 1000 * 60 * 5,
  });

  const isLoading = isCourseLoading || isFlagsLoading || isProfileLoading || isProgressLoading;
  const error = courseError || flagsError || profileError || progressError;

  // Extrair primeiro nome do perfil
  const state: HomeState = {
    userName: userStats?.name || (isProfileLoading ? "" : (user?.email?.split("@")[0] || "Usuário")),
    avatarUrl: userStats?.avatarUrl || undefined,
    xp: userStats?.xp ?? 0,
    progress: overallProgress ?? 0,
    hasCourseInProgress: !!currentCourse,
    hasStartedCourse: !!activityFlags?.hasStartedCourse,
    hasPosted: !!activityFlags?.hasPosted,
    hasCommented: !!activityFlags?.hasCommented,
    currentCourse: currentCourse || undefined,
  };

  return { state, isLoading, error };
}
