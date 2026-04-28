// src/features/courses/components/LessonMaterialsManager.tsx
"use client";

import { useState } from "react";
import { FileUp, Link as LinkIcon, Trash2, Loader2, Plus, ExternalLink, File } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { coursesApi } from "@/features/courses/api";
import { LessonMaterial } from "../types";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface LessonMaterialsManagerProps {
  lessonId: string;
  materials: LessonMaterial[];
  onUpdate: () => void;
}

export function LessonMaterialsManager({ lessonId, materials, onUpdate }: LessonMaterialsManagerProps) {
  const [loading, setLoading] = useState(false);
  const [addingType, setAddingType] = useState<'none' | 'file' | 'link'>('none');
  const [newData, setNewData] = useState({ title: "", url: "" });
  const [uploading, setUploading] = useState(false);

  const handleAddLink = async () => {
    if (!newData.title || !newData.url) {
      toast.error("Preencha o título e a URL do link.");
      return;
    }

    setLoading(true);
    try {
      await coursesApi.adminAddLessonMaterial({
        lesson_id: lessonId,
        type: 'link',
        title: newData.title,
        url: newData.url
      });
      toast.success("Link adicionado!");
      setNewData({ title: "", url: "" });
      setAddingType('none');
      onUpdate();
    } catch (error: any) {
      toast.error(`Erro ao adicionar link: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const publicUrl = await coursesApi.uploadMaterialFile(file);
      await coursesApi.adminAddLessonMaterial({
        lesson_id: lessonId,
        type: 'file',
        title: file.name,
        url: publicUrl
      });
      toast.success("Arquivo enviado com sucesso!");
      onUpdate();
    } catch (error: any) {
      toast.error(`Erro no upload: ${error.message}`);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Tem certeza que deseja excluir este material?")) return;

    try {
      await coursesApi.adminDeleteLessonMaterial(id);
      toast.success("Material removido!");
      onUpdate();
    } catch (error: any) {
      toast.error(`Erro ao remover: ${error.message}`);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <label className="text-11 font-black uppercase tracking-widest text-muted-foreground opacity-60">4. Materiais Complementares</label>
        <div className="flex gap-2">
          <Button 
            type="button" 
            variant="outline" 
            size="sm" 
            onClick={() => setAddingType(addingType === 'link' ? 'none' : 'link')}
            className={cn("h-8 gap-2", addingType === 'link' && "bg-primary/10 border-primary text-primary")}
          >
            <LinkIcon className="w-3.5 h-3.5" />
            Adicionar Link
          </Button>
          <div className="relative">
            <Button 
              type="button" 
              variant="outline" 
              size="sm" 
              disabled={uploading}
              className="h-8 gap-2"
            >
              {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileUp className="w-3.5 h-3.5" />}
              {uploading ? "Enviando..." : "Subir Arquivo"}
            </Button>
            <input 
              type="file" 
              className="absolute inset-0 opacity-0 cursor-pointer" 
              onChange={handleFileUpload}
              disabled={uploading}
            />
          </div>
        </div>
      </div>

      {/* Form para Link */}
      {addingType === 'link' && (
        <div className="p-4 rounded-xl border border-dashed border-primary/30 bg-primary/5 flex flex-col gap-3 animate-in fade-in slide-in-from-top-2">
          <div className="grid grid-cols-2 gap-3">
            <Input 
              placeholder="Rótulo (ex: Guia em PDF)" 
              value={newData.title}
              onChange={(e) => setNewData({ ...newData, title: e.target.value })}
              className="h-9"
            />
            <Input 
              placeholder="URL (https://...)" 
              value={newData.url}
              onChange={(e) => setNewData({ ...newData, url: e.target.value })}
              className="h-9"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setAddingType('none')}>Cancelar</Button>
            <Button type="button" size="sm" onClick={handleAddLink} disabled={loading}>
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
              Salvar Link
            </Button>
          </div>
        </div>
      )}

      {/* Lista de Materiais */}
      <div className="flex flex-col gap-2">
        {materials.length === 0 ? (
          <p className="text-13 text-muted-foreground italic bg-muted/30 p-4 rounded-xl border border-border/40 text-center">
            Nenhum material de apoio anexado ainda.
          </p>
        ) : (
          materials.map((material) => (
            <div 
              key={material.id}
              className="flex items-center justify-between p-3 rounded-xl border border-border/60 bg-card hover:border-primary/30 transition-all group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className={cn(
                  "p-2 rounded-lg shrink-0",
                  material.type === 'file' ? "bg-blue-500/10 text-blue-500" : "bg-orange-500/10 text-orange-500"
                )}>
                  {material.type === 'file' ? <File className="w-4 h-4" /> : <LinkIcon className="w-4 h-4" />}
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-14 font-bold truncate">{material.title}</span>
                  <a 
                    href={material.url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-11 text-muted-foreground truncate hover:text-primary flex items-center gap-1"
                  >
                    {material.url}
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </div>
              </div>
              <Button 
                type="button"
                variant="ghost" 
                size="icon" 
                onClick={() => handleDelete(material.id)}
                className="opacity-0 group-hover:opacity-100 text-destructive hover:bg-destructive/10 h-8 w-8 transition-all"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
