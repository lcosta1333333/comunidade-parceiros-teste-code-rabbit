import { useQuery } from '@tanstack/react-query';
import { coursesApi } from '../api';
import { useAuth } from '@/providers/auth-provider';

export function useCourses() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['courses', user?.id],
    queryFn: async () => {
      const courses = await coursesApi.getCourses();
      if (!user) return courses.map((c: any) => ({ ...c, progress_percentage: 0 }));

      // Busca progresso do usuário
      const progress = await coursesApi.getUserProgress(user.id);
      
      // Busca todas as lições para mapear quais pertencem a quais cursos
      // (Simplificação: em produção isso viria do backend já calculado)
      const coursesWithProgress = await Promise.all(courses.map(async (course: any) => {
        // Pega as lições deste curso (pode ser otimizado)
        const { lessons } = await coursesApi.getCourseDetail(course.id);
        const courseLessonIds = lessons.map((l: any) => l.id);
        
        const completedCount = progress.filter(p => 
          courseLessonIds.includes(p.lesson_id) && p.completed
        ).length;

        const total = course.total_lessons || lessons.length || 0;
        const percentage = total > 0 ? Math.round((completedCount / total) * 100) : 0;

        // Encontra a última lição assistida ou a primeira do curso
        const lastRead = progress
          .filter(p => courseLessonIds.includes(p.lesson_id))
          .sort((a, b) => new Date(b.completed_at || 0).getTime() - new Date(a.completed_at || 0).getTime())[0];
        
        const nextLessonToWatch = lastRead 
          ? lessons[lessons.findIndex(l => l.id === lastRead.lesson_id) + 1]?.id || lastRead.lesson_id
          : lessons[0]?.id;

        return {
          ...course,
          progress_percentage: percentage,
          completed_count: completedCount,
          last_lesson_id: nextLessonToWatch
        };
      }));

      return coursesWithProgress;
    },
    enabled: !!user,
  });
}
