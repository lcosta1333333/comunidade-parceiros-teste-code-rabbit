"use client";

import { useState, useRef } from "react";
import { Upload, X, File, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/providers/auth-provider";
import { ensureValidSupabaseSession } from "@/lib/supabase/auth-helper";

interface FileUploadProps {
  onUpload: (url: string) => void;
  onRemove: () => void;
  initialUrl?: string | null;
  bucket?: string;
  maxSizeMB?: number;
  className?: string;
}

export function FileUpload({ 
  onUpload, 
  onRemove, 
  initialUrl, 
  bucket = "courses", 
  maxSizeMB = 2,
  className 
}: FileUploadProps) {
  const { user, session } = useAuth();
  const [isUploading, setIsUploading] = useState(false);
  const [preview, setPreview] = useState(initialUrl || null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    // 1. Validar tamanho
    if (file.size > maxSizeMB * 1024 * 1024) {
      toast.error(`O arquivo deve ter no máximo ${maxSizeMB}MB.`);
      return;
    }

    // 2. Validar tipo
    if (!file.type.startsWith("image/")) {
      toast.error("Por favor, envie apenas imagens.");
      return;
    }

    setIsUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;
      const filePath = `thumbnails/${fileName}`;

      await ensureValidSupabaseSession(session, user?.id);

      const { error } = await supabase.storage
        .from(bucket)
        .upload(filePath, file);

      if (error) throw error;

      const { data: { publicUrl } } = supabase.storage
        .from(bucket)
        .getPublicUrl(filePath);

      setPreview(publicUrl);
      onUpload(publicUrl);
      toast.success("Upload concluído!");
    } catch (error: any) {
      console.error("[FileUpload] Error:", error.message);
      if (error.message.includes("bucket not found") || error.statusCode === "404") {
        toast.error("Erro: Bucket 'courses' não encontrado no Storage. Crie-o como público no Supabase.");
      } else {
        toast.error(`Erro no upload: ${error.message}`);
      }
    } finally {
      setIsUploading(false);
    }
  };

  const onSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const clear = () => {
    setPreview(null);
    onRemove();
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className={cn("w-full transition-all group", className)}>
      {!preview ? (
        <div 
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
          onDrop={(e) => { 
            e.preventDefault(); 
            e.stopPropagation(); 
            const file = e.dataTransfer.files?.[0];
            if (file) handleFile(file);
          }}
          className="relative flex flex-col items-center justify-center p-8 border-2 border-dashed border-border group-hover:border-primary/50 group-hover:bg-primary/5 cursor-pointer rounded-xl transition-all"
        >
          <input 
            type="file" 
            className="hidden" 
            ref={fileInputRef} 
            onChange={onSelect}
            accept="image/*"
          />
          {isUploading ? (
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <span className="text-12 font-bold text-muted-foreground">Enviando imagem...</span>
            </div>
          ) : (
            <>
              <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Upload className="w-6 h-6 text-muted-foreground group-hover:text-primary" />
              </div>
              <p className="text-14 font-bold text-foreground">Solte uma imagem ou clique para selecionar</p>
              <p className="text-12 text-muted-foreground mt-1">PNG, JPG ou WEBP até {maxSizeMB}MB</p>
            </>
          )}
        </div>
      ) : (
        <div className="relative group rounded-xl overflow-hidden border border-border shadow-sm">
          <img src={preview} className="w-full h-48 object-cover" alt="Preview" />
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <button 
              type="button"
              onClick={clear}
              className="bg-destructive text-white p-2 rounded-full hover:scale-110 transition-transform shadow-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="absolute top-2 left-2 bg-black/60 px-2 py-1 rounded text-white text-10 font-bold flex items-center gap-1">
             <File className="w-3 h-3" />
             Imagem Carregada
          </div>
        </div>
      )}
    </div>
  );
}
