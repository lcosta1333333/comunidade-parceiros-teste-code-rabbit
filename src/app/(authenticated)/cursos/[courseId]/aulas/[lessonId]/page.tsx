// src/app/(authenticated)/cursos/[courseId]/aulas/[lessonId]/page.tsx
"use client";

import { useParams } from "next/navigation";
import { useCourseDetail } from "@/features/courses/hooks/useCourseDetail";
import { useUserProgress } from "@/features/courses/hooks/useUserProgress";
import { LessonPlayer } from "@/features/courses/components/LessonPlayer";
import { CourseSidebar } from "@/features/courses/components/CourseSidebar";
import { useAuth } from "@/providers/auth-provider";
import { useEffect, useState } from "react";
import { Lesson, CourseWithProgress } from "@/features/courses/types";
import { useContextSidebar } from "@/hooks/use-context-sidebar";

export default function LessonPage() {
  const { courseId, lessonId } = useParams() as { courseId: string; lessonId: string };
  const { user } = useAuth();
  
  const { data: courseData, isLoading: isLoadingCourse } = useCourseDetail(courseId);
  const { data: progress, isLoading: isLoadingProgress } = useUserProgress(user?.id || "");

  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
  const [nextLessonId, setNextLessonId] = useState<string | undefined>();
  const [prevLessonId, setPrevLessonId] = useState<string | undefined>();
  const [allLessons, setAllLessons] = useState<Lesson[]>([]);
  
  const { setContent, clear } = useContextSidebar();

  useEffect(() => {
    if (courseData && lessonId && allLessons.length > 0) {
      setContent(
        <CourseSidebar 
          courseId={courseId}
          modules={courseData.modules}
          lessons={allLessons}
          progress={progress || []}
        />
      );
    }
    
    return () => clear();
  }, [courseData, lessonId, allLessons, progress, courseId, setContent, clear]);

  useEffect(() => {
    if (courseData && lessonId) {
      const { lessons } = courseData;
      setAllLessons(lessons);
      
      const lessonIndex = lessons.findIndex((l: Lesson) => l.id === lessonId);
      
      if (lessonIndex !== -1) {
        setCurrentLesson(lessons[lessonIndex]);
        setNextLessonId(lessons[lessonIndex + 1]?.id);
        setPrevLessonId(lessons[lessonIndex - 1]?.id);
      }
    }
  }, [courseData, lessonId]);

  if (isLoadingCourse || isLoadingProgress) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!courseData || !currentLesson) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-md">
        <h2 className="text-24 font-bold">Conteúdo não encontrado</h2>
        <p className="text-muted-foreground">O curso ou aula que você está procurando não existe.</p>
      </div>
    );
  }

  return (
    <div className="px-6 lg:px-[88px] pt-12 pb-12">
      <div className="flex flex-col gap-8">
        {/* Mobile Sidebar (Opcional: podemos adicionar um toggle mobile aqui se necessário) */}
        <div className="lg:hidden mb-4">
          {/* Aqui poderíamos renderizar o CourseSidebar em um Disclosure ou Sheet no mobile */}
        </div>

        <LessonPlayer
          userId={user?.id || ""}
          courseId={courseId}
          courseTitle={courseData.course.title}
          lesson={currentLesson}
          progress={progress || []}
          nextLessonId={nextLessonId}
          prevLessonId={prevLessonId}
        />
      </div>
    </div>
  );
}
