'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { RefreshCcw, LayoutDashboard } from 'lucide-react';
import { AppContainer } from '@/components/shared/app-container';

export default function HomeError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('HOME_PAGE_ERROR:', error);
  }, [error]);

  return (
    <AppContainer className="flex items-center justify-center min-h-[70vh]">
      <div className="bg-card border border-border/40 rounded-3xl p-8 md:p-12 shadow-sm text-center max-w-lg space-y-6">
        <div className="mx-auto w-16 h-16 bg-amber-500/10 rounded-2xl flex items-center justify-center">
          <LayoutDashboard className="w-8 h-8 text-amber-600" />
        </div>

        <div className="space-y-2">
          <h2 className="text-24 font-bold text-foreground">
            Erro ao carregar seu dashboard
          </h2>
          <p className="text-14 text-muted-foreground leading-relaxed">
            Não conseguimos processar o estado da sua conta no momento. Isso pode ser um problema temporário de conexão.
          </p>
        </div>

        <div className="pt-4">
          <Button 
            onClick={() => reset()}
            className="w-full h-11 font-bold gap-2 shadow-lg shadow-primary/20 active:scale-95 transition-all"
          >
            <RefreshCcw className="w-4 h-4" />
            Recarregar Dashboard
          </Button>
        </div>
      </div>
    </AppContainer>
  );
}
