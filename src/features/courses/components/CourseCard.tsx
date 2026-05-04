// components/CourseCard.tsx
import Link from 'next/link';
import { ChevronRight, CheckCircle2, GraduationCap } from 'lucide-react';
import { Course } from '../types';
import { cn } from '@/lib/utils';

interface CourseCardProps {
  course: Course & { progress_percentage?: number };
}

export function CourseCard({ course }: CourseCardProps) {
  const isCompleted = course.progress_percentage === 100;
  
  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow group flex flex-col h-full">

      <div className="h-40 relative overflow-hidden bg-muted/20 border-b border-border/5">
        {course.thumbnail_url ? (
          <img 
            src={course.thumbnail_url} 
            alt={course.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 bg-muted/20"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-muted/20">
            <GraduationCap className="w-10 h-10 text-muted-foreground/20" />
          </div>
        )}
        
        {/* Overlay de badge se necessário */}
        {isCompleted && (
          <div className="absolute top-3 right-3 px-3 py-1 bg-success text-white rounded-md text-11 font-bold tracking-tight shadow-sm flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Finalizado
          </div>
        )}
      </div>
      
      <div className="p-6 flex flex-col flex-1">
        <div className="mb-4 flex-1">
          <h3 className="text-16 font-bold text-foreground mb-1.5 line-clamp-2 min-h-[40px] leading-tight">{course.title}</h3>
          <p className="text-13 text-muted-foreground line-clamp-2 leading-relaxed min-h-[40px]">
            {course.description || 'Sem descrição disponível.'}
          </p>
        </div>

        <div className="mt-auto space-y-4">
          <div className="pt-3 border-t border-border/10">
            <div className="flex items-center justify-between mb-2">
              <span className="text-11 font-bold text-muted-foreground/60 uppercase tracking-wider">
                {course.progress_percentage || 0}% concluído
              </span>
              {isCompleted && (
                <span className="text-11 font-bold text-success flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Finalizado
                </span>
              )}
            </div>
            <div className="h-1 w-full bg-muted/40 rounded-full overflow-hidden">
              <div 
                className={cn(
                  "h-full transition-all duration-700",
                  isCompleted ? "bg-success" : "bg-primary"
                )}
                style={{ width: `${course.progress_percentage || 0}%` }}
              />
            </div>
          </div>

          <Link 
            href={`/cursos/${course.id}`}
            className={cn(
              "flex items-center justify-between w-full h-10 px-5 rounded-lg font-bold text-13 tracking-tight transition-all active:scale-[0.98]",
              isCompleted 
                ? "bg-success/10 text-success hover:bg-success/20 border border-success/10" 
                : "bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg shadow-primary/10"
            )}
          >
            {isCompleted ? 'Rever curso' : (course.progress_percentage || 0) > 0 ? 'Continuar curso' : 'Iniciar curso'}
            <ChevronRight className={cn("w-3.5 h-3.5", isCompleted ? "text-success" : "text-primary-foreground")} />
          </Link>
        </div>
      </div>
    </div>
  );
}
