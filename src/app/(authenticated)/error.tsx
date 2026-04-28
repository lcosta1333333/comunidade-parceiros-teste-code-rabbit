"use client";

import { useEffect } from "react";
import { AppContainer } from "@/components/shared/app-container";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("ErrorBoundary caught:", error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-xl text-center bg-background">
      <Logo variant="symbol" theme="color" className="w-16 h-16 mb-md" />
      <div className="w-20 h-20 bg-destructive/10 rounded-full flex items-center justify-center mb-md">
        <AlertTriangle className="w-10 h-10 text-destructive" />
      </div>
      <h2 className="text-24 font-bold text-foreground tracking-tight mb-2xs">
        Ops! Algo deu errado.
      </h2>
      <p className="text-16 font-medium text-muted-foreground mb-lg max-w-sm">
        Ocorreu um erro inesperado ao tentar carregar esta tela. Tente recarregar a página.
      </p>
      
      {/* RASTREADOR DE ERRO PARA AUDITORIA (Exclusivo Dev) */}
      <div className="mb-lg p-md bg-muted rounded-xl text-left max-w-2xl overflow-auto border">
        <p className="text-12 font-bold uppercase text-muted-foreground mb-2">Detalhes Técnicos:</p>
        <code className="text-12 text-destructive font-mono block break-all">
          {error.message || "Erro sem mensagem"} 
          {error.digest && ` (Digest: ${error.digest})`}
        </code>
      </div>

      <div className="flex gap-4">
        <Button onClick={() => window.location.reload()} variant="outline" className="h-11">
          Recarregar
        </Button>
        <Button onClick={() => reset()} className="bg-primary text-primary-foreground font-bold h-11 hover:bg-primary/90">
          Tentar novamente
        </Button>
      </div>
    </div>
  );
}
