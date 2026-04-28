// src/features/courses/components/CourseFormModal.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Save, Loader2, BookOpen } from "lucide-react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { coursesApi } from "@/features/courses/api";
import { Course } from "../types";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { logAdminAction } from "@/lib/admin/audit-log";
import { useAuth } from "@/providers/auth-provider";
import { FileUpload } from "@/components/ui/file-upload";

interface CourseFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  course?: Course | null; 
}

export function CourseFormModal({ open, onOpenChange, course }: CourseFormModalProps) {
  const router = useRouter();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    thumbnail_url: "",
    is_published: false,
  });

  const isEditing = !!course;

  useEffect(() => {
    if (course) {
      setFormData({
        title: course.title,
        description: course.description || "",
        thumbnail_url: course.thumbnail_url || "",
        is_published: course.is_published,
      });
    } else {
      setFormData({ title: "", description: "", thumbnail_url: "", is_published: false });
    }
  }, [course, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title) return;

    setLoading(true);
    const dataToSave = {
      ...formData,
      thumbnail_url: formData.thumbnail_url || null
    };

    try {
      if (isEditing && course) {
        await coursesApi.adminUpdateCourse(course.id, dataToSave);
        await logAdminAction({
          action: "course_update",
          target_type: "course",
          target_id: course.id,
          performed_by: user?.id || "unknown",
          meta: { title: formData.title }
        });
        toast.success("Curso atualizado!");
      } else {
        const newCourse = await coursesApi.adminCreateCourse({ ...dataToSave });
        await logAdminAction({
          action: "course_create",
          target_type: "course",
          target_id: newCourse.id,
          performed_by: user?.id || "unknown",
          meta: { title: formData.title }
        });
        toast.success("Novo curso criado! Redirecionando para a grade...");
        
        onOpenChange(false);
        router.push(`/admin/cursos/${newCourse.id}/conteudo`);
      }
    } catch (error: any) {
      console.error("Error saving course:", error);
      toast.error(`Erro: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] bg-card p-0 overflow-hidden border border-border shadow-2xl">
        <DialogHeader>
          <DialogTitle>
            <BookOpen className="w-5 h-5 text-primary" />
            {isEditing ? "Editar Treinamento" : "Novo Treinamento"}
          </DialogTitle>
          <DialogDescription>
            Gerencie o conteúdo do seu catálogo educacional.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-8 overflow-y-auto max-h-[70vh] custom-scrollbar">
          {/* 1. Título */}
          <div className="flex flex-col gap-2">
            <label className="text-11 font-bold tracking-tight text-muted-foreground opacity-60">1. Título do Curso</label>
            <Input
              placeholder="Digite o nome do curso"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
              className="h-12 border-border/60 rounded-lg text-16 focus-visible:ring-primary/20"
            />
          </div>

          {/* 2. Descrição Curta */}
          <div className="flex flex-col gap-2">
            <label className="text-11 font-bold tracking-tight text-muted-foreground opacity-60">2. Descrição Curta</label>
            <textarea
              rows={3}
              className="flex min-h-[90px] w-full rounded-lg border border-border/60 bg-background px-4 py-3 text-15 placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-none"
              placeholder="Fale brevemente sobre o curso..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          {/* 3. Capa do Curso (Full-Length Upload) */}
          <div className="flex flex-col gap-3">
            <label className="text-11 font-bold tracking-tight text-muted-foreground opacity-60">3. Capa do Curso (Upload)</label>
            <FileUpload 
              initialUrl={formData.thumbnail_url}
              onUpload={(url) => setFormData({ ...formData, thumbnail_url: url })}
              onRemove={() => setFormData({ ...formData, thumbnail_url: "" })}
            />
          </div>

          {/* 4. Status de Publicação (Radio-like) */}
          <div className="flex flex-col gap-3">
            <label className="text-11 font-bold tracking-tight text-muted-foreground opacity-60">4. Status de Publicação</label>
            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2 cursor-pointer group">
                <input 
                  type="radio" 
                  name="modal_status"
                  checked={!formData.is_published}
                  onChange={() => setFormData({ ...formData, is_published: false })}
                  className="w-4 h-4 text-primary border-border bg-background focus:ring-primary/20"
                />
                <span className={cn("text-14 font-bold transition-all", !formData.is_published ? "text-amber-600 scale-105" : "text-muted-foreground group-hover:text-foreground")}>
                  Rascunho
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer group">
                <input 
                  type="radio" 
                  name="modal_status"
                  checked={formData.is_published}
                  onChange={() => setFormData({ ...formData, is_published: true })}
                  className="w-4 h-4 text-primary border-border bg-background focus:ring-primary/20"
                />
                <span className={cn("text-14 font-bold transition-all", formData.is_published ? "text-emerald-600 scale-105" : "text-muted-foreground group-hover:text-foreground")}>
                  Publicado
                </span>
              </label>
            </div>
          </div>
        </form>

        <DialogFooter>
          <Button 
            variant="ghost" 
            type="button" 
            onClick={() => onOpenChange(false)} 
            className="font-bold text-muted-foreground"
          >
            Cancelar
          </Button>
          <Button 
            onClick={handleSubmit}
            disabled={loading || !formData.title} 
            className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold h-11 px-8 rounded-lg shadow-lg shadow-primary/20 min-w-[140px] flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <Save className="w-4 h-4" />
                {isEditing ? "Salvar Alterações" : "Criar Curso"}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
