"use client";

import { useState, useEffect, useRef } from "react";
import { Loader2, Image as ImageIcon, Paperclip, X, ArrowLeft } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { ensureValidSupabaseSession } from "@/lib/supabase/auth-helper";
import { useCreatePost } from "../hooks/use-create-post";
import { useAuth } from "@/providers/auth-provider";
import { updatePost } from "../api/update-post";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { optimizeImage } from "@/lib/utils/image-optimization";

import { 
  Dialog, DialogContent, DialogHeader, 
  DialogTitle, DialogFooter 
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface PostComposerProps {
  isOpen: boolean;
  onClose: () => void;
  onBack?: () => void;
  defaultTitle?: string;
  defaultSubtitle?: string;
  defaultBody?: string;
  postIdToEdit?: string;
  onEditSuccess?: () => void;
  courseId?: string;
  lessonId?: string;
  courseTitle?: string;
  lessonTitle?: string;
  videoUrl?: string;
}

export function PostComposer({ 
  isOpen, 
  onClose,
  onBack,
  defaultTitle = "",
  defaultSubtitle = "",
  defaultBody = "",
  postIdToEdit,
  onEditSuccess,
  courseId: initialCourseId = "",
  lessonId: initialLessonId = "",
  courseTitle: initialCourseTitle = "",
  lessonTitle: initialLessonTitle = "",
  videoUrl: initialVideoUrl = "",
}: PostComposerProps) {
  // Form State
  const [title, setTitle] = useState(defaultTitle);
  const [subtitle, setSubtitle] = useState(defaultSubtitle);
  const [body, setBody] = useState(defaultBody);
  const [courseId, setCourseId] = useState(initialCourseId);
  const [lessonId, setLessonId] = useState(initialLessonId);
  const [courseTitle, setCourseTitle] = useState(initialCourseTitle);
  const [lessonTitle, setLessonTitle] = useState(initialLessonTitle);
  const [videoUrl, setVideoUrl] = useState(initialVideoUrl);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const lastTemplateRef = useRef({ 
    title: defaultTitle, 
    body: defaultBody,
    lessonId: initialLessonId 
  });

  // Sincroniza valores iniciais apenas quando um novo template é selecionado
  useEffect(() => {
    if (isOpen) {
      const templateChanged = 
        lastTemplateRef.current.title !== defaultTitle || 
        lastTemplateRef.current.body !== defaultBody ||
        lastTemplateRef.current.lessonId !== initialLessonId;

      if (templateChanged) {
        setTitle(defaultTitle);
        setSubtitle(defaultSubtitle);
        setBody(defaultBody);
        setCourseId(initialCourseId);
        setLessonId(initialLessonId);
        setCourseTitle(initialCourseTitle);
        setLessonTitle(initialLessonTitle);
        setVideoUrl(initialVideoUrl);
        setImageFile(null);
        setImagePreview(null);
        lastTemplateRef.current = { 
          title: defaultTitle, 
          body: defaultBody,
          lessonId: initialLessonId
        };
      }
    }
  }, [
    isOpen, defaultTitle, defaultSubtitle, defaultBody, 
    initialCourseId, initialLessonId, initialCourseTitle, 
    initialLessonTitle, initialVideoUrl
  ]);

  const { mutateAsync: createPost, isPending: isCreating } = useCreatePost();
  const [isUpdating, setIsUpdating] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const isPublishing = isCreating || isUpdating || isUploading;
  
  const { user, session } = useAuth();
  const queryClient = useQueryClient();

  const titleInputRef = useRef<HTMLTextAreaElement>(null);
  const subtitleInputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Ajuste automático da altura dos textareas para evitar sobreposições
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        if (titleInputRef.current) {
          titleInputRef.current.style.height = "auto";
          titleInputRef.current.style.height = `${titleInputRef.current.scrollHeight}px`;
        }
        if (subtitleInputRef.current) {
          subtitleInputRef.current.style.height = "auto";
          subtitleInputRef.current.style.height = `${subtitleInputRef.current.scrollHeight}px`;
        }
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen, title, subtitle]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("A imagem deve ter no máximo 5MB");
        return;
      }
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePublish = async () => {
    console.log("PostComposer: handlePublish disparado!", { 
      title, 
      isValid, 
      isPublishing, 
      user: user?.id,
      hasImage: !!imageFile 
    });
    
    if (!title.trim() || !body.trim()) {
      console.warn("PostComposer: Tentativa de publicação com campos vazios.");
      return;
    }

    // Circuito de segurança: timeout de 15s para destravar o spinner se o banco pendurar
    const safetyTimeout = setTimeout(() => {
      // Se ainda estiver publicando após 15s, forçamos o destravamento
      console.error("PostComposer: Timeout de segurança atingido (15s). Destravando UI...");
      setIsUpdating(false);
      setIsUploading(false);
      
      // Tentativa de fechar o modal para não deixar o usuário preso, 
      // mesmo que o processo continue no background do banco
      toast.error("O servidor está demorando para responder", {
        description: "Sua publicação pode demorar alguns minutos para aparecer. Tente atualizar a página."
      });
      onClose(); 
    }, 15000);
    
    try {
      console.log("PostComposer: Iniciando fluxo de publicação...");
      let imageUrl = undefined;
      const generatedPostId = crypto.randomUUID();

      // Se houver imagem, faz o upload primeiro
      if (imageFile && user) {
        setIsUploading(true);
        try {
          console.log("Otimizando imagem antes do upload...");
          const optimizedBlob = await optimizeImage(imageFile, 1200);

          // Validações do blob otimizado
          if (optimizedBlob.size === 0) {
            throw new Error("Otimização gerou arquivo vazio - imagem inválida?");
          }
          if (optimizedBlob.size > 5 * 1024 * 1024) {
            throw new Error(`Imagem otimizada ainda > 5MB (${Math.round(optimizedBlob.size / 1024 / 1024)}MB)`);
          }

          console.log(`Imagem otimizada: ${Math.round(optimizedBlob.size / 1024)}KB`);
          const optimizedFile = new File([optimizedBlob], imageFile.name, { type: "image/jpeg" });

          const fileExt = "jpg";
          const timestamp = Date.now();
          const fileName = `${user.id}/${generatedPostId}/${timestamp}.${fileExt}`;
          const bucketName = process.env.NEXT_PUBLIC_STORAGE_BUCKET_FEED || 'feed_posts';
          
          // Verificação de segurança da sessão do Supabase antes do upload
          await ensureValidSupabaseSession(session, user.id);

          console.log("Iniciando upload da imagem otimizada...", fileName);
          
          const { data: uploadData, error: uploadError } = await supabase.storage
            .from(bucketName)
            .upload(fileName, optimizedFile);

          if (uploadError) {
            console.error("Erro no Storage:", {
              message: uploadError.message,
              statusCode: (uploadError as any).statusCode,
              bucket: bucketName
            });

            // Mensagens de erro mais específicas
            if ((uploadError as any).statusCode === 404) {
              toast.error("Bucket de storage não encontrado", {
                description: `Verifique se o bucket '${bucketName}' existe no Supabase Storage.`
              });
            } else if ((uploadError as any).statusCode === 403) {
              toast.error("Sem permissão para fazer upload", {
                description: "Verifique as políticas RLS do bucket de storage."
              });
            } else {
              toast.error("Erro ao subir imagem", {
                description: uploadError.message || `Verifique o bucket '${bucketName}'.`
              });
            }
            throw uploadError;
          }

          // Validação extra: verificar se upload retornou dados válidos
          if (!uploadData || !uploadData.path) {
            throw new Error("Upload realizado mas não retornou caminho do arquivo");
          }

          const { data: { publicUrl } } = supabase.storage
            .from(bucketName)
            .getPublicUrl(uploadData.path);
          
          imageUrl = publicUrl;
          console.log("Upload concluído! URL:", imageUrl);
        } catch (optimizeError) {
          console.error("Falha na otimização/upload:", optimizeError);
          throw optimizeError;
        } finally {
          setIsUploading(false);
        }
      }

      if (postIdToEdit) {
        console.log("Atualizando post existente:", postIdToEdit);
        setIsUpdating(true);
        await updatePost(
          postIdToEdit, 
          title, 
          body, 
          subtitle, 
          imageUrl || undefined,
          courseId || undefined,
          lessonId || undefined,
          courseTitle || undefined,
          lessonTitle || undefined,
          videoUrl || undefined
        );
        toast.success("Publicação atualizada!");
        queryClient.invalidateQueries({ queryKey: ["posts"] });
        queryClient.invalidateQueries({ queryKey: ["post", postIdToEdit] });
        setIsUpdating(false);
        onClose();
        onEditSuccess?.();
      } else {
        console.log("Enviando NOVO post para o banco de dados...");
        const result = await createPost({ 
          id: generatedPostId,
          title, 
          subtitle, 
          body,
          imageUrl,
          authorId: user?.id,
          courseId: courseId || undefined,
          lessonId: lessonId || undefined,
          courseTitle: courseTitle || undefined,
          lessonTitle: lessonTitle || undefined,
          videoUrl: videoUrl || undefined,
        });
        console.log("Post criado com sucesso!", result);
        toast.success("Publicação enviada!", {
          description: "Você ganhou +10 XP por contribuir com a comunidade."
        });
        onClose();
      }
    } catch (error: any) {
      console.error("DEBUG CRÍTICO: Falha ao salvar post:", error);
      const detail = error.message || "Erro desconhecido";
      toast.error("Erro ao salvar publicação", {
        description: `Detalhe: ${detail}. Tente novamente.`
      });
      setIsUpdating(false);
      setIsUploading(false);
    } finally {
      if (typeof safetyTimeout !== 'undefined') {
        clearTimeout(safetyTimeout);
      }
    }
  };

  const isValid = title.trim() && body.trim();

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !isPublishing && onClose()}>
      <DialogContent className="w-[calc(100vw-24px)] sm:w-full sm:max-w-2xl">
        <DialogHeader className="flex flex-row items-center gap-3">
          {onBack && !postIdToEdit && !isPublishing && (
            <button 
              onClick={onBack}
              className="p-1.5 -ml-1.5 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-full transition-colors flex items-center justify-center shrink-0"
              title="Voltar para templates"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <DialogTitle className="flex-1 text-left">
            {postIdToEdit ? "Editar publicação" : "Criar publicação"}
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col p-6 gap-6 max-h-[70vh] overflow-y-auto bg-background">
          {/* Title Input */}
          <textarea 
            ref={titleInputRef}
            rows={1}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              e.target.style.height = 'auto';
              e.target.style.height = e.target.scrollHeight + 'px';
            }}
            disabled={isPublishing}
            autoFocus
            placeholder="Qual é sua dúvida ou insight principal?"
            maxLength={200}
            className="w-full text-24 md:text-32 font-bold text-foreground bg-transparent outline-none placeholder:text-muted-foreground/30 disabled:opacity-50 resize-none overflow-hidden break-words whitespace-pre-wrap tracking-tight leading-tight"
          />

          {/* Subtitle Input */}
          <textarea 
            ref={subtitleInputRef}
            rows={1}
            value={subtitle}
            onChange={(e) => {
              setSubtitle(e.target.value);
              e.target.style.height = 'auto';
              e.target.style.height = e.target.scrollHeight + 'px';
            }}
            disabled={isPublishing}
            placeholder="Resuma o contexto aqui..."
            maxLength={300}
            className="w-full text-16 md:text-18 font-bold text-muted-foreground bg-transparent outline-none placeholder:text-muted-foreground/40 disabled:opacity-50 resize-none overflow-hidden break-words whitespace-pre-wrap leading-tight"
          />

          {/* Lesson Context Indicator */}
          {lessonTitle && (
            <div className="flex items-center justify-between p-4 bg-primary/5 border border-primary/10 rounded-xl animate-in fade-in slide-in-from-top-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center text-primary">
                  <Paperclip className="w-5 h-5" />
                </div>
                <div className="flex flex-col">
                  <span className="text-12 font-bold text-primary uppercase tracking-wider">Discutindo aula</span>
                  <span className="text-14 font-medium text-foreground">{lessonTitle} • <span className="text-muted-foreground">{courseTitle}</span></span>
                </div>
              </div>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => {
                  setLessonId("");
                  setLessonTitle("");
                  setCourseId("");
                  setCourseTitle("");
                  setVideoUrl("");
                }}
                className="text-muted-foreground hover:text-red-500"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          )}

          {/* Image Preview Area */}
          {imagePreview && (
            <div className="relative w-full overflow-hidden rounded-xl border border-border/40 bg-muted/30 flex items-center justify-center group">
              <img 
                src={imagePreview} 
                className="w-full h-auto max-h-[400px] object-contain animate-in fade-in duration-300" 
                alt="Preview" 
              />
              <button 
                onClick={() => {
                  setImageFile(null);
                  setImagePreview(null);
                }}
                className="absolute top-2 right-2 p-1.5 bg-black/60 text-white rounded-full hover:bg-black/80 transition-colors"
                title="Remover imagem"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <hr className="border-border/40" />

          {/* Body Textarea */}
          <textarea 
            value={body}
            onChange={(e) => {
              setBody(e.target.value);
              e.target.style.height = 'auto';
              e.target.style.height = e.target.scrollHeight + 'px';
            }}
            disabled={isPublishing}
            placeholder="Descreva com detalhes seu pensamento..."
            maxLength={10000}
            className="w-full text-16 text-foreground bg-transparent outline-none placeholder:text-muted-foreground/40 resize-none leading-relaxed disabled:opacity-50 break-words whitespace-pre-wrap min-h-[120px] font-medium"
          />
        </div>

        <DialogFooter className="relative z-10 flex flex-row items-center justify-between gap-2 px-6 py-4 bg-background">
          <div className="flex items-center gap-4">
            {!postIdToEdit && (
              <div className="flex items-center gap-1">
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  accept="image/*"
                  onChange={handleImageSelect}
                />
                <Button 
                  type="button"
                  variant="ghost" 
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isPublishing}
                  className="h-9 w-9 p-0 rounded-full hover:bg-primary/10 hover:text-primary transition-colors"
                >
                  <ImageIcon className="w-5 h-5" />
                </Button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
             {!isPublishing && (
               <Button variant="ghost" onClick={onClose} className="font-bold text-muted-foreground">
                 Cancelar
               </Button>
             )}
             <Button 
                type="button"
                disabled={!isValid || isPublishing}
                onClick={handlePublish}
                className="bg-primary hover:bg-primary/90 text-white font-bold px-8 h-11 rounded-lg shadow-lg active:scale-[0.98] transition-all min-w-[140px]"
             >
                {isPublishing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  postIdToEdit ? "Salvar Alterações" : "Publicar agora"
                )}
             </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
