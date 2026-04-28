'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { AlertTriangle, RefreshCcw } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Logar o erro em um serviço de monitoramento (ex: Sentry) no futuro
    console.error('CRITICAL APP ERROR:', error);
  }, [error]);

  return (
    <html>
      <body className="flex flex-col items-center justify-center min-h-screen bg-slate-50 p-6 text-center font-sans">
        <div className="bg-white p-12 rounded-3xl shadow-xl max-w-lg border border-red-100">
          <div className="flex justify-center mb-6">
            <div className="bg-red-50 p-4 rounded-full">
              <AlertTriangle className="w-12 h-12 text-red-500" />
            </div>
          </div>
          
          <h1 className="text-24 md:text-32 font-black text-slate-900 mb-2">
            Algo deu errado!
          </h1>
          
          <p className="text-slate-500 mb-8 leading-relaxed">
            Ocorreu um erro inesperado ao carregar esta página. Nossa equipe técnica já foi notificada.
          </p>

          <div className="flex flex-col gap-4">
            <Button 
              onClick={() => reset()}
              className="bg-primary hover:bg-primary/90 text-white font-bold h-12 rounded-xl flex items-center justify-center gap-2"
            >
              <RefreshCcw className="w-4 h-4" />
              Tentar novamente
            </Button>
            
            <Button 
              variant="outline"
              onClick={() => window.location.href = '/'}
              className="text-slate-600 font-bold h-12 rounded-xl"
            >
              Voltar para o Início
            </Button>
          </div>

          <div className="mt-8 pt-8 border-t border-slate-100">
            <p className="text-12 text-slate-400 font-mono">
              ID do Erro: {error.digest || 'N/A'}
            </p>
          </div>
        </div>
      </body>
    </html>
  );
}
