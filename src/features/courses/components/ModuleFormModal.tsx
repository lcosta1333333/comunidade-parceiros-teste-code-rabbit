// src/features/courses/components/ModuleFormModal.tsx
"use client";

import { useState, useEffect } from "react";
import { Save, Loader2 } from "lucide-react";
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
import { Module } from "../types";
import { toast } from "sonner";
import { logAdminAction } from "@/lib/admin/audit-log";
import { useAuth } from "@/providers/auth-provider";

interface ModuleFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courseId: string;
  module?: Module | null;
  onSuccess: () => void;
}

export function ModuleFormModal({ open, onOpenChange, courseId, module, onSuccess }: ModuleFormModalProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState("");
  const isEditing = !!module;

  useEffect(() => {
    if (module) setTitle(module.title);
    else setTitle("");
  }, [module, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) return;

    setLoading(true);
    try {
      if (isEditing && module) {
        await coursesApi.adminUpdateModule(module.id, { title });
        
        await logAdminAction({
          action: "module_update",
          target_type: "module",
          target_id: module.id,
          performed_by: user?.id || "unknown",
          meta: { title, course_id: courseId }
        });

        toast.success("Módulo atualizado!");
      } else {
        const newModule = await coursesApi.adminCreateModule({ 
          course_id: courseId, 
          title, 
          order: 99 
        });

        await logAdminAction({
          action: "module_create",
          target_type: "module",
          target_id: newModule.id,
          performed_by: user?.id || "unknown",
          meta: { title, course_id: courseId }
        });

        toast.success("Módulo criado!");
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
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Editar Módulo" : "Novo Módulo"}
          </DialogTitle>
          <DialogDescription>
            Agrupe suas aulas por assunto neste treinamento.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <label className="text-11 font-black uppercase tracking-widest text-muted-foreground opacity-60">Título do Módulo</label>
            <Input 
              value={title} 
              onChange={(e) => setTitle(e.target.value)} 
              placeholder="Ex: Introdução ao Mercado"
              required
              className="h-11 border-border/60 rounded-lg focus-visible:ring-primary/20"
            />
          </div>
        </form>

        <DialogFooter>
          <Button variant="ghost" type="button" onClick={() => onOpenChange(false)} className="font-bold text-muted-foreground">
            Cancelar
          </Button>
          <Button 
            onClick={handleSubmit}
            disabled={loading || !title} 
            className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold h-11 px-8 rounded-lg shadow-lg shadow-primary/20 min-w-[120px] flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {isEditing ? "Salvar" : "Criar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
