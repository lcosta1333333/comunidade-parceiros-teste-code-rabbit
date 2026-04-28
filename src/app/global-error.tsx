'use client';

import { useEffect } from 'react';
import { AlertTriangle, RefreshCcw } from 'lucide-react';

/**
 * GlobalError é o Error Boundary de última instância do Next.js.
 * Ele DEVE renderizar as tags <html> e <body> porque substitui o RootLayout em caso de erro.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log detalhado para diagnóstico
    console.error('FATAL_ROOT_ERROR:', error);
  }, [error]);

  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-background flex items-center justify-center p-6 font-sans">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="mx-auto w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center">
            <AlertTriangle className="w-10 h-10 text-red-500" />
          </div>

          <div className="space-y-2">
            <h1 className="text-24 font-bold tracking-tight text-foreground">
              Erro Crítico de Inicialização
            </h1>
            <p className="text-14 text-muted-foreground leading-relaxed">
              Não foi possível carregar a estrutura básica do portal. Isso pode ser causado por uma falha de conexão ou erro interno nos serviços.
            </p>
          </div>

          {error.digest && (
            <div className="bg-muted px-3 py-1.5 rounded border border-border/40">
              <code className="text-11 font-mono text-muted-foreground">
                Diagnostic ID: {error.digest}
              </code>
            </div>
          )}

          <div className="pt-4">
            <button
              onClick={() => {
                // Limpeza forte de estado antes de tentar novamente
                window.location.reload();
              }}
              className="w-full h-12 bg-primary text-primary-foreground font-bold rounded-lg flex items-center justify-center gap-2 hover:opacity-90 active:scale-95 transition-all shadow-lg shadow-primary/20"
            >
              <RefreshCcw className="w-4 h-4" />
              Recarregar Aplicação
            </button>
          </div>

          <p className="text-11 text-muted-foreground/40 font-bold uppercase tracking-widest">
            Pure Elite System &copy; 2026
          </p>
        </div>
      </body>
    </html>
  );
}
