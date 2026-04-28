"use client";

import { useState } from "react";
import { useAuth } from "@/providers/auth-provider";
import { createReport } from "../api/moderation-api";
import { ReportTargetType } from "../types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2, AlertTriangle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface ReportDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  targetId: string;
  targetType: ReportTargetType;
}

const REASONS = [
  { id: "spam", label: "Spam ou Propaganda", description: "Conteúdo repetitivo ou comercial não autorizado." },
  { id: "inappropriate", label: "Conteúdo Inapropriado", description: "Linguagem ofensiva, nudez ou violência." },
  { id: "harassment", label: "Assédio ou Ódio", description: "Ataques pessoais ou discurso de ódio." },
  { id: "off_topic", label: "Fora do Tópico", description: "Conteúdo que não pertence a esta comunidade." },
  { id: "other", label: "Outro motivo", description: "Algo que não se encaixa nas opções acima." },
];

export function ReportDialog({
  isOpen,
  onOpenChange,
  targetId,
  targetType,
}: ReportDialogProps) {
  const { user } = useAuth();
  const [selectedReason, setSelectedReason] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  async function handleReport() {
    if (!user || !selectedReason) return;

    setIsSubmitting(true);
    try {
      await createReport({
        target_id: targetId,
        target_type: targetType,
        reason: selectedReason,
        reporter_id: user.id,
      });
      setIsSuccess(true);
      // Fecha o modal após 2 segundos em caso de sucesso
      setTimeout(() => {
        onOpenChange(false);
        // Reset state after closure animation
        setTimeout(() => {
          setIsSuccess(false);
          setSelectedReason(null);
        }, 300);
      }, 2000);
    } catch (error) {
      console.error("Erro ao denunciar:", error);
      alert("Houve um erro ao enviar sua denúncia. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-md bg-destructive/10 flex items-center justify-center shrink-0">
               <AlertTriangle className="w-5 h-5 text-destructive" />
             </div>
             <DialogTitle>Denunciar conteúdo</DialogTitle>
          </div>
          <DialogDescription>
            Ajude-nos a manter a comunidade segura. Por que você está denunciando este {targetType === 'post' ? 'post' : 'comentário'}?
          </DialogDescription>
        </DialogHeader>

        {isSuccess ? (
          <div className="p-12 flex flex-col items-center justify-center gap-4 text-center animate-in fade-in zoom-in duration-300">
            <div className="w-16 h-16 rounded-md bg-success/10 flex items-center justify-center shadow-inner">
              <CheckCircle2 className="w-10 h-10 text-success" />
            </div>
            <div>
              <p className="text-18 font-bold text-foreground tracking-tight">Denúncia recebida!</p>
              <p className="text-14 text-muted-foreground mt-1 font-medium">
                Nossa equipe de moderação irá analisar o conteúdo em breve.
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="p-6 flex flex-col gap-3">
              {REASONS.map((reason) => (
                <button
                  key={reason.id}
                  onClick={() => setSelectedReason(reason.id)}
                  className={cn(
                    "flex flex-col items-start gap-0.5 p-4 rounded-lg border text-left transition-all",
                    selectedReason === reason.id
                      ? "bg-primary/5 border-primary ring-1 ring-primary shadow-sm"
                      : "bg-background border-border hover:border-primary/30 hover:bg-muted/50"
                  )}
                >
                   <span className={cn(
                    "text-14 font-bold transition-colors tracking-tight",
                    selectedReason === reason.id ? "text-primary" : "text-foreground"
                  )}>
                    {reason.label}
                  </span>
                  <span className="text-12 text-muted-foreground font-medium opacity-80">
                    {reason.description}
                  </span>
                </button>
              ))}
            </div>

            <DialogFooter>
              <DialogClose render={<Button variant="ghost" className="font-bold text-muted-foreground" />}>
                Cancelar
              </DialogClose>
              <Button
                onClick={handleReport}
                disabled={!selectedReason || isSubmitting}
                variant="destructive"
                className="font-bold h-11 px-8 rounded-lg shadow-lg shadow-destructive/10 active:scale-[0.98] transition-all min-w-[140px]"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  "Enviar denúncia"
                )}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
