"use client";

import React, { useState, useRef } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Mission, ProofData } from "../types";
import { campaignsApi } from "../api";
import { useAuth } from "@/providers/auth-provider";
import { ensureValidSupabaseSession } from "@/lib/supabase/auth-helper";
import { ImageIcon, LinkIcon, FileText, Loader2, CheckCircle2, X, Trophy, Info } from "lucide-react";
import { MISSION_PROOF_ACCEPTED_EXTENSIONS, MISSION_PROOF_ACCEPTED_TYPES, MISSION_PROOF_MAX_SIZE_BYTES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { campaignQueryKeys } from "../query-keys";

interface Props {
  mission: Mission;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSuccess: () => void;
}

type Stage = 'idle' | 'uploading' | 'submitting' | 'success';

const ERROR_MESSAGES: Record<string, string> = {
  already_submitted:    'Você já enviou a comprovação para esta missão. Aguarde a análise.',
  already_approved:     'Esta missão já foi aprovada.',
  max_attempts_reached: 'Limite de tentativas atingido para esta missão.',
  invalid_file_type:    'Formato inválido. Use JPG, PNG ou WebP.',
  file_too_large:       'Arquivo muito grande. Máximo 5MB.',
  upload_failed:        'Falha no envio da imagem. Tente novamente.',
};

function resolveError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  return ERROR_MESSAGES[msg] ?? 'Erro ao enviar. Verifique sua conexão.';
}

export function MissionSubmissionModal({ mission, open, onOpenChange, onSuccess }: Props) {
  const queryClient = useQueryClient();
  const { user, session } = useAuth();
  const [stage, setStage] = useState<Stage>('idle');
  const [error, setError] = useState<string | null>(null);

  const [textValue, setTextValue]     = useState('');
  const [urlValue, setUrlValue]       = useState('');
  const [imageFile, setImageFile]     = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!MISSION_PROOF_ACCEPTED_TYPES.includes(file.type)) {
      setError(ERROR_MESSAGES.invalid_file_type);
      return;
    }
    if (file.size > MISSION_PROOF_MAX_SIZE_BYTES) {
      setError(ERROR_MESSAGES.file_too_large);
      return;
    }

    setError(null);
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  function removeImage() {
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function validate(): string | null {
    const hasText  = textValue.trim().length >= 10;
    const hasUrl   = urlValue.trim().length > 0;
    const hasImage = !!imageFile;

    if (mission.proof_required && !hasText && !hasUrl && !hasImage) {
      return 'Esta missão exige comprovação. Preencha pelo menos uma das opções abaixo.';
    }

    if (textValue.trim().length > 0 && textValue.trim().length < 10) {
      return 'O texto deve ter no mínimo 10 caracteres.';
    }

    if (urlValue.trim().length > 0) {
      try { new URL(urlValue); } catch { return 'O link informado é inválido.'; }
    }

    return null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const validationError = validate();
    if (validationError) { setError(validationError); return; }

    try {
      const proofData: ProofData = { text: null, url: null, image_url: null };

      if (textValue.trim()) proofData.text = textValue.trim();
      if (urlValue.trim())  proofData.url  = urlValue.trim();

      if (imageFile) {
        setStage('uploading');
        setUploadProgress(30);
        await ensureValidSupabaseSession(session, user?.id);
        const imageUrl = await campaignsApi.uploadMissionProofImage(imageFile, mission.id);
        setUploadProgress(100);
        proofData.image_url = imageUrl;
      }

      setStage('submitting');
      await campaignsApi.submitMissionProof(mission.id, proofData);
      
      // Invalida o cache global da fila de admin e a campanha ativa do usuário atual
      queryClient.invalidateQueries({ queryKey: campaignQueryKeys.adminPendingGlobal() });
      queryClient.invalidateQueries({ queryKey: campaignQueryKeys.active() });
      
      setStage('success');
      onSuccess();
    } catch (err) {
      setStage('idle');
      setError(resolveError(err));
    }
  }

  function handleClose(v: boolean) {
    if (stage === 'submitting' || stage === 'uploading') return;
    if (!v) {
      setStage('idle');
      setError(null);
      setTextValue('');
      setUrlValue('');
      setImageFile(null);
      setImagePreview(null);
      setUploadProgress(0);
    }
    onOpenChange(v);
  }

  const isWorking = stage === 'uploading' || stage === 'submitting';

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-[520px] rounded-[24px] p-0 overflow-hidden border-none shadow-2xl bg-background">
        
        {/* HEADER COM CONTEXTO */}
        <div className="relative px-6 pt-8 pb-6 bg-muted/30 border-b border-border/40">
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-4 right-4 text-muted-foreground hover:bg-muted rounded-full w-8 h-8"
            onClick={() => handleClose(false)}
          >
            <X className="w-4 h-4" />
          </Button>

          <div className="flex flex-col gap-3 pr-8">
            <div className="flex items-center gap-2">
              <div className="px-2.5 py-1 rounded-full bg-primary/10 text-primary text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 w-fit">
                <Trophy className="w-3 h-3" /> +{mission.xp_reward} XP
              </div>
              {mission.proof_required && (
                <div className="px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-600 border border-amber-500/20 text-[10px] font-black uppercase tracking-widest w-fit">
                  Exige Comprovação
                </div>
              )}
            </div>
            
            <DialogTitle className="text-20 sm:text-24 font-black tracking-tight leading-tight text-foreground">
              {mission.title}
            </DialogTitle>
            
            {mission.description && (
              <p className="text-14 text-muted-foreground leading-relaxed">
                {mission.description}
              </p>
            )}
          </div>
        </div>

        {stage === 'success' ? (
          <div className="px-6 py-12 flex flex-col items-center gap-4 text-center bg-white">
            <div className="w-16 h-16 rounded-full bg-green-50 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8 text-green-500" />
            </div>
            <div className="space-y-1">
              <p className="text-20 font-black text-foreground">Atividade enviada!</p>
              <p className="text-14 text-muted-foreground max-w-[280px] mx-auto">
                Sua missão está em análise. Você receberá o XP assim que for aprovada.
              </p>
            </div>
            <Button
              className="mt-4 w-full max-w-[200px] h-12 rounded-xl font-bold !text-white text-14"
              onClick={() => handleClose(false)}
            >
              Concluir
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col max-h-[65vh]">
            
            <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar bg-white">
              {mission.proof_required && (
                <div className="flex items-start gap-3 p-4 rounded-xl bg-primary/5 border border-primary/10">
                  <Info className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <p className="text-13 text-primary/90 font-medium leading-relaxed">
                    Escolha a melhor forma de comprovar que você completou a missão. <strong>Preencha pelo menos uma das opções abaixo.</strong>
                  </p>
                </div>
              )}

              {/* OPÇÃO: TEXTO */}
              <div className="space-y-2">
                <Label className="text-12 font-black uppercase tracking-widest flex items-center gap-2 text-foreground">
                  <FileText className="w-4 h-4 text-muted-foreground" />
                  Texto ou Relato <span className="text-muted-foreground/60 font-medium normal-case tracking-normal ml-1">(Opcional)</span>
                </Label>
                <Textarea
                  value={textValue}
                  onChange={e => { setTextValue(e.target.value); setError(null); }}
                  placeholder="Descreva o que você fez..."
                  className={cn(
                    "resize-none rounded-xl text-14 min-h-[100px] transition-colors",
                    textValue.length > 0 && textValue.trim().length < 10 
                      ? "border-destructive/50 bg-destructive/5 focus:bg-destructive/10" 
                      : "bg-muted/20 border-border/60 focus:bg-background"
                  )}
                  disabled={isWorking}
                />
                {textValue.length > 0 && textValue.trim().length < 10 && (
                  <p className="text-12 font-medium text-destructive mt-1.5 flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5" />
                    Digite no mínimo 10 caracteres. Faltam {10 - textValue.trim().length} para enviar.
                  </p>
                )}
              </div>

              {/* OPÇÃO: LINK */}
              <div className="space-y-2">
                <Label className="text-12 font-black uppercase tracking-widest flex items-center gap-2 text-foreground">
                  <LinkIcon className="w-4 h-4 text-muted-foreground" />
                  Link Externo <span className="text-muted-foreground/60 font-medium normal-case tracking-normal ml-1">(Opcional)</span>
                </Label>
                <Input
                  type="url"
                  value={urlValue}
                  onChange={e => setUrlValue(e.target.value)}
                  placeholder="https://..."
                  className="h-12 rounded-xl text-14 bg-muted/20 border-border/60 focus:bg-background transition-colors"
                  disabled={isWorking}
                />
              </div>

              {/* OPÇÃO: IMAGEM */}
              <div className="space-y-2">
                <Label className="text-12 font-black uppercase tracking-widest flex items-center gap-2 text-foreground">
                  <ImageIcon className="w-4 h-4 text-muted-foreground" />
                  Upload de Imagem <span className="text-muted-foreground/60 font-medium normal-case tracking-normal ml-1">(Opcional)</span>
                </Label>

                {imagePreview ? (
                  <div className="relative rounded-xl overflow-hidden border-2 border-border/50 bg-muted/20 p-2">
                    <div className="relative rounded-lg overflow-hidden aspect-video bg-black/5">
                      <img
                        src={imagePreview}
                        alt="Preview"
                        className="w-full h-full object-contain"
                      />
                      {!isWorking && (
                        <button
                          type="button"
                          onClick={removeImage}
                          className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/90 backdrop-blur shadow-sm flex items-center justify-center hover:bg-destructive hover:text-white transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                      {stage === 'uploading' && (
                        <div className="absolute inset-0 bg-background/80 backdrop-blur-sm flex flex-col items-center justify-center gap-3">
                          <Loader2 className="w-8 h-8 animate-spin text-primary" />
                          <div className="w-40 h-2 bg-muted rounded-full overflow-hidden">
                            <div
                              className="h-full bg-primary transition-all duration-300 rounded-full"
                              style={{ width: `${uploadProgress}%` }}
                            />
                          </div>
                          <p className="text-12 font-black text-foreground">{uploadProgress}% Enviando...</p>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isWorking}
                    className="w-full h-32 rounded-xl border-2 border-dashed border-border/60 hover:border-primary hover:bg-primary/5 transition-all flex flex-col items-center justify-center gap-3 text-muted-foreground group focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    <div className="w-10 h-10 rounded-full bg-muted group-hover:bg-primary/10 flex items-center justify-center transition-colors">
                      <ImageIcon className="w-5 h-5 group-hover:text-primary" />
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-14 font-bold text-foreground">Clique para fazer upload</span>
                      <span className="text-11 opacity-70">Formatos suportados: JPG, PNG ou WebP (Máx. 5MB)</span>
                    </div>
                  </button>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept={MISSION_PROOF_ACCEPTED_EXTENSIONS}
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

            </div>

            {/* RODAPÉ E BOTÕES */}
            <div className="px-6 py-5 bg-muted/20 border-t border-border/40 flex flex-col gap-4 shrink-0">
              {error && (
                <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20 flex gap-3 items-start w-full animate-in slide-in-from-bottom-2 fade-in">
                  <Info className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
                  <p className="text-13 font-bold text-destructive leading-snug">{error}</p>
                </div>
              )}
              
              <div className="flex items-center gap-3 w-full">
              <Button
                type="button"
                variant="ghost"
                className="flex-1 h-12 rounded-xl font-bold text-14 hover:bg-muted"
                onClick={() => handleClose(false)}
                disabled={isWorking}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                className={cn(
                  "flex-1 h-12 rounded-xl font-bold !text-white text-14 shadow-lg transition-all",
                  isWorking ? "opacity-80" : "shadow-primary/25 hover:-translate-y-0.5"
                )}
                disabled={isWorking}
              >
                {isWorking ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {stage === 'uploading' ? 'Enviando...' : 'Processando...'}
                  </>
                ) : 'Concluir Missão'}
              </Button>
            </div>
            </div>

          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
