"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { 
  ChevronLeft, Plus, Edit, Trash2, GripVertical, 
  BookOpen, Video, Files, Loader2, LayoutGrid, CheckCircle, Circle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { coursesApi } from "@/features/courses/api";
import { Course, Module, Lesson } from "@/features/courses/types";
import { toast } from "sonner";
import { ModuleFormModal } from "@/features/courses/components/ModuleFormModal";
import { LessonFormModal } from "@/features/courses/components/LessonFormModal";
import { cn } from "@/lib/utils";
import { logAdminAction } from "@/lib/admin/audit-log";
import { useAuth } from "@/providers/auth-provider";

export default function AdminCourseContentPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const courseId = params.id as string;

  const [isLoading, setIsLoading] = useState(true);
  const [courseData, setCourseData] = useState<{
    course: Course;
    modules: Module[];
    lessons: Lesson[];
  } | null>(null);

  // Modals state
  const [moduleModal, setModuleModal] = useState<{ open: boolean; module: Module | null }>({ open: false, module: null });
  const [lessonModal, setLessonModal] = useState<{ open: boolean; moduleId: string; lesson: Lesson | null }>({ open: false, moduleId: "", lesson: null });

  useEffect(() => {
    fetchData();
  }, [courseId]);

  async function fetchData() {
    setIsLoading(true);
    try {
      const data = await coursesApi.getCourseDetail(courseId);
      setCourseData(data);
    } catch (error: any) {
      toast.error(`Erro ao carregar curso: ${error.message}`);
      router.push("/admin/cursos");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleDeleteModule(id: string) {
    if (!confirm("Tem certeza? Todas as aulas deste módulo serão deletadas.")) return;
    try {
      await coursesApi.adminDeleteModule(id);
      
      await logAdminAction({
        action: "module_delete",
        target_type: "module",
        target_id: id,
        performed_by: user?.id || "unknown",
        meta: { course_id: courseId }
      });

      toast.success("Módulo excluído!");
      fetchData();
    } catch (error: any) {
      toast.error(`Erro ao excluir: ${error.message}`);
    }
  }

  async function handleDeleteLesson(id: string) {
    if (!confirm("Excluir esta aula?")) return;
    try {
      await coursesApi.adminDeleteLesson(id);

      await logAdminAction({
        action: "lesson_delete",
        target_type: "lesson",
        target_id: id,
        performed_by: user?.id || "unknown",
        meta: { course_id: courseId }
      });

      toast.success("Aula excluída!");
      fetchData();
    } catch (error: any) {
      toast.error(`Erro ao excluir: ${error.message}`);
    }
  }

  if (isLoading || !courseData) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-20 gap-4">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
        <p className="text-14 text-muted-foreground animate-pulse">Carregando estrutura do curso...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2xl">
      {/* Modals */}
      <ModuleFormModal 
        open={moduleModal.open} 
        onOpenChange={(open) => setModuleModal(prev => ({ ...prev, open }))}
        courseId={courseId}
        module={moduleModal.module}
        onSuccess={fetchData}
      />
      <LessonFormModal
        open={lessonModal.open}
        onOpenChange={(open) => setLessonModal(prev => ({ ...prev, open }))}
        moduleId={lessonModal.moduleId}
        lesson={lessonModal.lesson}
        onSuccess={fetchData}
      />

      <header className="flex flex-col gap-xl">
        <button 
          onClick={() => router.push("/admin/cursos")}
          className="flex items-center gap-xs text-14 font-bold text-muted-foreground hover:text-primary transition-colors group px-0 w-fit"
        >
          <ChevronLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          Voltar para lista
        </button>

        <div className="flex items-center justify-between gap-md">
          <div className="flex flex-col gap-xs">
            <div className="flex items-center gap-2 mb-1">
              <BookOpen className="w-5 h-5 text-primary" />
              <span className="text-12 font-bold text-primary uppercase tracking-wider">Gestão de Grade</span>
            </div>
            <h1 className="text-32 font-bold text-foreground tracking-tight">{courseData.course.title}</h1>
            <p className="text-16 text-muted-foreground">Organize os módulos e adicione as aulas de vídeo.</p>
          </div>

          <Button 
            onClick={() => setModuleModal({ open: true, module: null })}
            className="bg-primary text-white font-bold h-11 px-xl rounded-xl shadow-lg hover:bg-primary/90"
          >
            <Plus className="w-5 h-5 mr-1" />
            Novo Módulo
          </Button>
        </div>
      </header>

      <div className="flex flex-col gap-xl">
        {courseData.modules.length === 0 ? (
          <div className="bg-card border-2 border-dashed border-border/60 rounded-3xl p-5xl flex flex-col items-center justify-center gap-4 text-center">
            <LayoutGrid className="w-12 h-12 text-muted-foreground opacity-20" />
            <div className="max-w-xs flex flex-col gap-1">
              <p className="text-18 font-bold text-foreground">Sua grade está vazia</p>
              <p className="text-14 text-muted-foreground">Comece criando o primeiro módulo para organizar seu conteúdo.</p>
            </div>
            <Button variant="outline" className="mt-2 font-bold px-lg" onClick={() => setModuleModal({ open: true, module: null })}>
              Adicionar Módulo
            </Button>
          </div>
        ) : (
          courseData.modules.map((module, mIndex) => (
            <div key={module.id} className="bg-card border border-border/50 rounded-3xl overflow-hidden shadow-sm">
              {/* Header do Módulo */}
              <div className="bg-muted/30 px-xl py-lg flex items-center justify-between border-b border-border/40">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold text-14">
                    {String(mIndex + 1).padStart(2, '0')}
                  </div>
                  <h3 className="text-18 font-bold text-foreground">{module.title}</h3>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" className="w-9 h-9" onClick={() => setModuleModal({ open: true, module })}>
                    <Edit className="w-4 h-4 text-muted-foreground" />
                  </Button>
                  <Button variant="ghost" size="icon" className="w-9 h-9 hover:bg-destructive/10 hover:text-destructive" onClick={() => handleDeleteModule(module.id)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                  <Button 
                    variant="ghost" 
                    className="flex items-center gap-2 px-4 py-2 font-bold text-primary hover:bg-primary/10 rounded-lg ml-md"
                    onClick={() => setLessonModal({ open: true, moduleId: module.id, lesson: null })}
                  >
                    <Plus className="w-4 h-4" />
                    Nova Aula
                  </Button>
                </div>
              </div>

              {/* Lista de Aulas */}
              <div className="divide-y divide-border/20">
                {courseData.lessons.filter(l => l.module_id === module.id).length === 0 ? (
                  <div className="px-xl py-xl text-center text-14 text-muted-foreground italic">
                    Nenhuma aula neste módulo.
                  </div>
                ) : (
                  courseData.lessons.filter(l => l.module_id === module.id).map((lesson, lIndex) => (
                    <div key={lesson.id} className="group flex items-center gap-4 px-xl py-5 hover:bg-muted/20 transition-colors">
                      <div className="flex items-center justify-center w-6 h-6 text-muted-foreground opacity-30 group-hover:opacity-100 cursor-grab">
                        <GripVertical className="w-4 h-4" />
                      </div>
                      
                      <div className="flex-1 flex flex-col gap-0.5">
                        <span className="text-15 font-bold text-foreground">{lesson.title}</span>
                        <div className="flex items-center gap-xl">
                          {lesson.video_url && (
                            <div className="flex items-center gap-1.5 text-12 text-emerald-600 font-bold">
                              <Video className="w-3.5 h-3.5" />
                              Vídeo configurado
                            </div>
                          )}
                          {lesson.content && (
                            <div className="flex items-center gap-1.5 text-12 text-blue-600 font-bold">
                              <Files className="w-3.5 h-3.5" />
                              Com material
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="icon" className="w-9 h-9" onClick={() => setLessonModal({ open: true, moduleId: module.id, lesson })}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="w-9 h-9 hover:bg-destructive/10 hover:text-destructive" onClick={() => handleDeleteLesson(lesson.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
