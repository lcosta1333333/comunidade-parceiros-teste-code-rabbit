// components/CourseSidebar.tsx
"use client";

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { CheckCircle2, Circle, ChevronDown, ChevronRight } from 'lucide-react';
import { Module, Lesson, UserProgress } from '../types';
import { cn } from '@/lib/utils';
import { useState } from 'react';

interface CourseSidebarProps {
  courseId: string;
  modules: Module[];
  lessons: Lesson[];
  progress: UserProgress[];
}

export function CourseSidebar({ courseId, modules, lessons, progress }: CourseSidebarProps) {
  const params = useParams();
  const currentLessonId = params.lessonId as string;
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>(
    modules.reduce((acc, m) => ({ ...acc, [m.id]: true }), {})
  );

  const toggleModule = (moduleId: string) => {
    setExpandedModules(prev => ({
      ...prev,
      [moduleId]: !prev[moduleId]
    }));
  };

  const isLessonCompleted = (lessonId: string) => {
    return progress.some(p => p.lesson_id === lessonId && p.completed);
  };

  return (
    <div className="flex flex-col h-full w-full">
      <div className="pb-md border-b border-border mb-md">
        <h2 className="text-16 font-bold text-foreground tracking-tight">Conteúdo do Curso</h2>
      </div>

      <nav className="flex-1 overflow-y-auto overflow-x-hidden">
        {modules.map((module) => (
          <div key={module.id} className="mb-xs">
            <button
              onClick={() => toggleModule(module.id)}
              className="w-full flex items-center justify-between py-md hover:bg-muted/50 transition-colors text-left rounded-m"
            >
              <span className="text-14 font-semibold text-foreground truncate">
                {module.title}
              </span>
              {expandedModules[module.id] ? (
                <ChevronDown className="w-4 h-4 text-muted-foreground mr-xs" />
              ) : (
                <ChevronRight className="w-4 h-4 text-muted-foreground mr-xs" />
              )}
            </button>

            {expandedModules[module.id] && (
              <div className="flex flex-col ml-xs border-l border-border/50">
                {lessons
                  .filter(l => l.module_id === module.id)
                  .map((lesson) => {
                    const isActive = currentLessonId === lesson.id;
                    const completed = isLessonCompleted(lesson.id);

                    return (
                      <Link
                        key={lesson.id}
                        href={`/cursos/${courseId}/aulas/${lesson.id}`}
                        className={cn(
                          "flex items-center gap-md px-md py-s text-14 transition-colors group rounded-m",
                          isActive 
                            ? "bg-primary/10 text-primary font-medium" 
                            : "text-muted-foreground hover:text-foreground hover:bg-muted/30"
                        )}
                      >
                        {completed ? (
                          <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 text-muted-foreground group-hover:text-foreground flex-shrink-0" />
                        )}
                        <span className="truncate">{lesson.title}</span>
                      </Link>
                    );
                  })}
              </div>
            )}
          </div>
        ))}
      </nav>
    </div>
  );
}
