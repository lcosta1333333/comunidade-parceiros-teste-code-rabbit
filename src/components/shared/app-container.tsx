import { cn } from "@/lib/utils";

interface AppContainerProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * AppContainer
 * 
 * Componente padronizado para controlar a largura e o padding lateral
 * de todas as páginas autenticadas do sistema.
 * 
 * Desktop: px-[88px]
 * Mobile: px-6
 */
export function AppContainer({ children, className }: AppContainerProps) {
  return (
    <div className={cn("w-full px-6 lg:px-[88px] flex flex-col", className)}>
      {children}
    </div>
  );
}
