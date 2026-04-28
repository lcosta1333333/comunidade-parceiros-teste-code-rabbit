// src/features/courses/components/LessonFormModal.tsx
"use client";

import { useState, useEffect } from "react";
import { Save, Loader2, Play } from "lucide-react";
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
import { LessonMaterialsManager } from "./LessonMaterialsManager";
import { Lesson } from "../types";
import { toast } from "sonner";
import { logAdminAction } from "@/lib/admin/audit-log";
import { useAuth } from "@/providers/auth-provider";

interface LessonFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  moduleId: string;
  lesson?: Lesson | null;
  onSuccess: () => void;
}

export function LessonFormModal({ open, onOpenChange, moduleId, lesson, onSuccess }: LessonFormModalProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    video_url: "",
    content: "",
  });
  
  const isEditing = !!lesson;

  useEffect(() => {
    if (lesson) {
      setFormData({
        title: lesson.title,
        video_url: lesson.video_url || "",
        content: lesson.content || "",
      });
    } else {
      setFormData({ title: "", video_url: "", content: "" });
    }
  }, [lesson, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title) return;

    setLoading(true);
    try {
      if (isEditing && lesson) {
        await coursesApi.adminUpdateLesson(lesson.id, formData);
        
        await logAdminAction({
          action: "lesson_update",
          target_type: "lesson",
          target_id: lesson.id,
          performed_by: user?.id || "unknown",
          meta: { title: formData.title, module_id: moduleId }
        });

        toast.success("Aula atualizada!");
      } else {
        const newLesson = await coursesApi.adminCreateLesson({ 
          module_id: moduleId, 
          ...formData, 
          order: 99 
        });

        await logAdminAction({
          action: "lesson_create",
          target_type: "lesson",
          target_id: newLesson.id,
          performed_by: user?.id || "unknown",
          meta: { title: formData.title, module_id: moduleId }
        });

        toast.success("Aula criada!");
      }
      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      toast.error(`Erro: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Editar Aula" : "Nova Aula"}
          </DialogTitle>
          <DialogDescription>
            Defina o vídeo e o material complementar desta aula.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-6 overflow-y-auto max-h-[70vh] custom-scrollbar">
          {/* Título */}
          <div className="flex flex-col gap-2">
            <label className="text-11 font-black uppercase tracking-widest text-muted-foreground opacity-60">1. Título da Aula</label>
            <Input 
              value={formData.title} 
              onChange={(e) => setFormData({ ...formData, title: e.target.value })} 
              placeholder="Ex: 01. O que é Marketing?"
              required
              className="h-11 border-border/60 rounded-lg focus-visible:ring-primary/20"
            />
          </div>

          {/* Vídeo */}
          <div className="flex flex-col gap-2">
            <label className="text-11 font-black uppercase tracking-widest text-muted-foreground opacity-60">2. URL do Vídeo (YouTube/Vimeo/MP4)</label>
            <div className="relative">
              <Play className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input 
                value={formData.video_url} 
                onChange={(e) => setFormData({ ...formData, video_url: e.target.value })} 
                placeholder="https://youtube.com/watch?v=..."
                className="h-11 pl-10 border-border/60 rounded-lg focus-visible:ring-primary/20"
              />
            </div>
          </div>

          {/* Conteúdo */}
          <div className="flex flex-col gap-2">
            <label className="text-11 font-black uppercase tracking-widest text-muted-foreground opacity-60">3. Material de Apoio (Markdown)</label>
            <textarea
              rows={6}
              className="flex min-h-[120px] w-full rounded-lg border border-border/60 bg-background px-4 py-3 text-15 placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-none shadow-sm"
              placeholder="Links úteis, resumo ou avisos da aula..."
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
            />
          </div>

          {/* Materiais de Apoio (Apenas Edição) */}
          {isEditing && lesson && (
            <div className="pt-4 border-t border-border/40">
              <LessonMaterialsManager 
                lessonId={lesson.id} 
                materials={lesson.materials || []} 
                onUpdate={onSuccess} 
              />
            </div>
          )}
        </form>

        <DialogFooter>
          <Button variant="ghost" type="button" onClick={() => onOpenChange(false)} className="font-bold text-muted-foreground">
            Cancelar
          </Button>
          <Button 
            onClick={handleSubmit}
            disabled={loading || !formData.title} 
            className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold h-11 px-8 rounded-lg shadow-lg shadow-primary/20 min-w-[140px] flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {isEditing ? "Salvar" : "Criar Aula"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
