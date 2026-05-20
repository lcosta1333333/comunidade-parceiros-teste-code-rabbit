"use client";

import { useState } from "react";
import { useCourses } from "@/features/courses/hooks/useCourses";
import { Plus, GraduationCap, Edit, Trash2, Eye, LayoutGrid, Loader2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CourseFormModal } from "@/features/courses/components/CourseFormModal";
import { coursesApi } from "@/features/courses/api";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { useQueryClient } from "@tanstack/react-query";
import { Course } from "@/features/courses/types";
import { logAdminAction } from "@/lib/admin/audit-log";
import { useAuth } from "@/providers/auth-provider";

export default function AdminCoursesPage() {
  const { data: courses, isLoading } = useCourses();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  // State for Form Modal (Create/Edit)
  const [formOpen, setFormOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  
  // State for Delete Dialog
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleEdit = (course: Course) => {
    setSelectedCourse(course);
    setFormOpen(true);
  };

  const handleNew = () => {
    setSelectedCourse(null);
    setFormOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setIsDeleting(true);
    try {
      await coursesApi.adminDeleteCourse(deleteId);
      
      await logAdminAction({
        action: "course_delete",
        target_type: "course",
        target_id: deleteId,
        performed_by: user?.id || "unknown",
        meta: { id: deleteId }
      });

      toast.success("Curso excluído com sucesso!");
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      setDeleteId(null);
    } catch (error: any) {
      toast.error(`Erro ao excluir: ${error.message}`);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex flex-col gap-2xl">
      {/* Modals */}
      <CourseFormModal 
        open={formOpen} 
        onOpenChange={setFormOpen} 
        course={selectedCourse} 
      />

      <Dialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader className="p-6 border-b border-border/40 bg-muted/5">
            <DialogTitle className="text-20 font-bold tracking-tight flex items-center gap-2 text-destructive">
              <Trash2 className="w-5 h-5" />
              Excluir Curso permanentemente?
            </DialogTitle>
            <DialogDescription className="text-14">
              Esta ação é **irreversível**. Todos os módulos, aulas e progresso serão deletados.
            </DialogDescription>
          </DialogHeader>
          
          <div className="p-6">
            <p className="text-14 leading-relaxed text-muted-foreground">
              Você está prestes a remover todos os dados vinculados a este treinamento. Certifique-se de que não existem alunos ativos dependendo deste conteúdo no momento.
            </p>
          </div>

          <DialogFooter className="p-6 border-t border-border/40 bg-muted/5 flex flex-row items-center justify-end gap-4">
            <Button variant="ghost" onClick={() => setDeleteId(null)} className="font-bold text-muted-foreground hover:bg-muted">
              Cancelar
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleDelete}
              disabled={isDeleting}
              className="font-bold h-11 px-8 rounded-lg shadow-lg active:scale-[0.98] transition-all min-w-[140px] flex items-center justify-center gap-2"
            >
              {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Confirmar Exclusão"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      <header className="flex items-center justify-between gap-md">
        <div className="flex flex-col gap-xs font-bold">
          <div className="flex items-center gap-2 mb-1">
            <LayoutGrid className="w-5 h-5 text-primary" />
            <span className="text-12 font-bold text-primary tracking-tight">Acervo Educacional</span>
          </div>
          <h1 className="text-32 font-bold text-foreground tracking-tight">Gerenciar Cursos</h1>
          <p className="text-16 text-muted-foreground">Crie e edite o catálogo de conteúdos exclusivos da comunidade.</p>
        </div>
        
        <Button 
          onClick={handleNew}
          className="flex items-center gap-xs px-xl py-s bg-primary text-primary-foreground font-bold rounded-xl hover:bg-primary/90 transition-all shadow-md active:scale-95"
        >
          <Plus className="w-5 h-5" />
          Novo Curso
        </Button>
      </header>

      <div className="bg-card border border-border/40 rounded-2xl overflow-hidden shadow-sm">
        <table className="w-full text-left">
          <thead className="bg-muted/30 border-b border-border/40">
            <tr>
              <th className="px-xl py-lg text-12 font-bold text-muted-foreground tracking-tight">Módulos/Aulas</th>
              <th className="px-xl py-lg text-12 font-bold text-muted-foreground tracking-tight">Título do Curso</th>
              <th className="px-xl py-lg text-12 font-bold text-muted-foreground tracking-tight">Status</th>
              <th className="px-xl py-lg text-12 font-bold text-muted-foreground tracking-tight text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/30">
            {isLoading ? (
              [1, 2, 3, 4].map((i: any) => (
                <tr key={i} className="animate-pulse">
                  <td className="px-xl py-xl"><div className="h-5 w-16 bg-muted rounded-full mx-auto" /></td>
                  <td className="px-xl py-xl"><div className="h-4 w-60 bg-muted rounded" /></td>
                  <td className="px-xl py-xl"><div className="h-4 w-20 bg-muted rounded" /></td>
                  <td className="px-xl py-xl text-right"><div className="h-8 w-32 bg-muted rounded ml-auto" /></td>
                </tr>
              ))
            ) : (courses || []).length > 0 ? (
              courses?.map((course: Course) => (
                <tr key={course.id} className="hover:bg-muted/20 transition-colors group">
                  <td className="px-xl py-xl text-center">
                    <span className="text-12 font-bold text-muted-foreground opacity-40 group-hover:opacity-100 transition-opacity">
                      {(course as any).total_lessons || 0}
                    </span>
                  </td>
                  <td className="px-xl py-xl font-bold text-foreground text-15">{course.title}</td>
                  <td className="px-xl py-xl">
                    <span className={`px-2.5 py-1 rounded-md text-11 font-bold tracking-tight border ${
                      course.is_published 
                      ? "bg-success/10 text-success border-success/20" 
                      : "bg-amber-100/50 text-amber-700 border-amber-200"
                    }`}>
                      {course.is_published ? "Publicado" : "Rascunho"}
                    </span>
                  </td>
                  <td className="px-xl py-xl text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Link 
                        href={`/cursos/${course.id}/aulas`}
                        className="p-2 text-muted-foreground hover:text-primary transition-colors flex items-center justify-center rounded-lg hover:bg-primary/10"
                        title="Abrir no site"
                      >
                        <Eye className="w-5 h-5" />
                      </Link>
                      
                      <Link
                        href={`/admin/cursos/${course.id}/conteudo`}
                        className="p-2 text-muted-foreground hover:text-primary transition-colors flex items-center justify-center rounded-lg hover:bg-primary/10"
                        title="Gerenciar Conteúdo (Módulos/Aulas)"
                      >
                        <GraduationCap className="w-5 h-5" />
                      </Link>

                      <button 
                        onClick={() => handleEdit(course)}
                        className="p-2 text-muted-foreground hover:text-primary transition-colors flex items-center justify-center rounded-lg hover:bg-primary/10"
                        title="Editar Informações do Curso"
                      >
                        <Edit className="w-5 h-5" />
                      </button>

                      <button 
                        onClick={() => setDeleteId(course.id)}
                        className="p-2 text-muted-foreground hover:text-destructive transition-colors flex items-center justify-center rounded-lg hover:bg-destructive/10"
                        title="Excluir Curso permanentemente"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={4} className="px-xl py-3xl text-center">
                  <div className="flex flex-col items-center gap-2">
                    <LayoutGrid className="w-10 h-10 text-muted-foreground/20" />
                    <p className="text-16 text-muted-foreground italic font-medium">Nenhum curso cadastrado ainda.</p>
                    <Button variant="link" onClick={handleNew} className="font-bold">Começar agora</Button>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
